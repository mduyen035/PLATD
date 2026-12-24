import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

class CancelError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { id } = await context.params;

  try {
    const updatedOrder = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id },
        include: {
          items: true,
          payment: true,
          promotionUsage: true,
        },
      });

      if (!order) {
        throw new CancelError("Không tìm thấy đơn hàng.", 404);
      }

      // Quyền hủy: Customer sở hữu đơn hoặc Admin
      if (auth.user.role === "CUSTOMER" && order.userId !== auth.user.id) {
        throw new CancelError("Bạn không có quyền thực hiện thao tác này.", 403);
      }

      // BR-ORD-07 & BR-CAN-01: Chỉ được hủy khi PENDING hoặc CONFIRMED
      if (order.status !== "PENDING" && order.status !== "CONFIRMED") {
        throw new CancelError("Đơn hàng không còn đủ điều kiện để hủy.", 400);
      }

      // BR-ORD-12 & BR-CAN-03: Kiểm tra lại trạng thái nguyên tử để tránh hoàn kho 2 lần
      const updateRes = await tx.order.updateMany({
        where: {
          id: order.id,
          status: { in: ["PENDING", "CONFIRMED"] },
        },
        data: { status: "CANCELLED" },
      });

      if (updateRes.count !== 1) {
        throw new CancelError("Đơn hàng không còn đủ điều kiện để hủy.", 409);
      }

      // BR-CAN-02, BR-CAN-08, BR-PRD-17: Hoàn đủ tồn kho từng biến thể (kể cả vượt 1.000 hoặc ngừng bán)
      for (const item of order.items) {
        await tx.productVariant.update({
          where: { id: item.variantId },
          data: { stock: { increment: item.quantity } },
        });
      }

      // BR-CP-14, BR-CP-20, BR-CAN-04: Hoàn 1 lượt Coupon & khôi phục quyền dùng (không tự kích hoạt mã hết hạn/vô hiệu hóa)
      if (order.promotionId && order.promotionUsage && order.promotionUsage.status === "USED") {
        await tx.promotionUsage.update({
          where: { id: order.promotionUsage.id },
          data: {
            status: "REFUNDED",
            refundedAt: new Date(),
          },
        });
        await tx.promotion.updateMany({
          where: {
            id: order.promotionId,
            usedCount: { gt: 0 },
          },
          data: { usedCount: { decrement: 1 } },
        });
      }

      // BR-CAN-05 & BR-CAN-06: Cập nhật trạng thái thanh toán
      if (order.payment) {
        if (order.payment.status === "PAID") {
          // Đơn QR đã thanh toán -> Đã hoàn tiền mô phỏng
          await tx.payment.update({
            where: { id: order.payment.id },
            data: {
              status: "REFUNDED",
              refundedAt: new Date(),
            },
          });
        } else {
          // Đơn COD chưa thanh toán -> Đã hủy (không hoàn tiền)
          await tx.payment.update({
            where: { id: order.payment.id },
            data: { status: "CANCELLED" },
          });
        }
      }

      // BR-ORD-10: Lưu lịch sử trạng thái
      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          fromStatus: order.status,
          toStatus: "CANCELLED",
          changedById: auth.user.id,
          changedByRole: auth.user.role,
          changedByName: auth.user.fullName,
          note:
            auth.user.role === "ADMIN"
              ? "Quản trị viên hủy đơn hàng."
              : "Khách hàng hủy đơn hàng.",
        },
      });

      return tx.order.findUnique({
        where: { id: order.id },
        include: {
          items: true,
          payment: true,
          statusHistories: { orderBy: { createdAt: "asc" } },
          returnRequest: true,
        },
      });
    });

    return NextResponse.json({
      message: "Hủy đơn hàng thành công.",
      order: updatedOrder,
    });
  } catch (err) {
    if (err instanceof CancelError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Không thể hủy đơn hàng." },
      { status: 500 }
    );
  }
}
