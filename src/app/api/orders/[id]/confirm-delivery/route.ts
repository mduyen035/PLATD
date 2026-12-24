import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { getVietnamDateString } from "@/lib/format";
import { prisma } from "@/lib/prisma";

class DeliveryError extends Error {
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
  // BR-ORD-06: Chỉ Customer sở hữu đơn được xác nhận nhận hàng (Admin không được xác nhận thay)
  const auth = await requireRole("CUSTOMER", "Bạn không có quyền thực hiện thao tác này.");
  if (auth.error) return auth.error;

  const { id } = await context.params;

  try {
    const updatedOrder = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id },
        include: { payment: true },
      });

      if (!order) {
        throw new DeliveryError("Không tìm thấy đơn hàng.", 404);
      }

      if (order.userId !== auth.user.id) {
        throw new DeliveryError("Bạn không có quyền thực hiện thao tác này.", 403);
      }

      // BR-ORD-08: Chỉ được xác nhận nhận hàng khi đơn Đang giao (SHIPPING)
      if (order.status !== "SHIPPING") {
        throw new DeliveryError("Không thể chuyển đơn hàng sang trạng thái này.", 400);
      }

      const now = new Date();
      const deliveredDateVN = getVietnamDateString(now);

      const updateRes = await tx.order.updateMany({
        where: { id: order.id, status: "SHIPPING" },
        data: {
          status: "DELIVERED",
          deliveredAt: now,
          deliveredDateVN,
        },
      });

      if (updateRes.count !== 1) {
        throw new DeliveryError("Không thể chuyển đơn hàng sang trạng thái này.", 409);
      }

      // BR-ORD-09: Chuyển COD sang Đã thanh toán (QR đã PAID giữ nguyên)
      if (order.payment && order.payment.status !== "PAID") {
        await tx.payment.update({
          where: { id: order.payment.id },
          data: {
            status: "PAID",
            paidAt: now,
          },
        });
      }

      // BR-ORD-10: Lưu lịch sử trạng thái
      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          fromStatus: "SHIPPING",
          toStatus: "DELIVERED",
          changedById: auth.user.id,
          changedByRole: auth.user.role,
          changedByName: auth.user.fullName,
          note: "Khách hàng xác nhận đã nhận được hàng.",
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
      message: "Xác nhận nhận hàng thành công.",
      order: updatedOrder,
    });
  } catch (err) {
    if (err instanceof DeliveryError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Không thể xác nhận nhận hàng." },
      { status: 500 }
    );
  }
}
