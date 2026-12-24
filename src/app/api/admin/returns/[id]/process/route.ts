import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { validateReason } from "@/lib/validation";

class ReturnProcessError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole("ADMIN", "Bạn không có quyền thực hiện thao tác này.");
  if (auth.error) return auth.error;

  const { id } = await context.params;

  try {
    const body = await request.json();
    const action = body.action; // "APPROVE" | "REJECT"

    if (action !== "APPROVE" && action !== "REJECT") {
      return NextResponse.json(
        { error: "Thao tác xử lý yêu cầu trả hàng không hợp lệ." },
        { status: 400 }
      );
    }

    let rejectReason: string | null = null;
    if (action === "REJECT") {
      const reasonRes = validateReason(body.rejectReason);
      if (!reasonRes.ok) {
        return NextResponse.json({ error: reasonRes.error }, { status: 400 });
      }
      rejectReason = reasonRes.value;
    }

    // BR-RET-05, BR-RET-09, BR-RET-10..16: Xử lý nguyên tử trong 1 giao dịch
    const result = await prisma.$transaction(async (tx) => {
      const req = await tx.returnRequest.findUnique({
        where: { id },
        include: {
          order: {
            include: { items: true, payment: true },
          },
        },
      });

      if (!req) {
        throw new ReturnProcessError("Không tìm thấy yêu cầu trả hàng.", 404);
      }

      // BR-RET-09 & BR-RET-15: Chỉ xử lý yêu cầu đang PENDING
      if (req.status !== "PENDING") {
        throw new ReturnProcessError("Yêu cầu trả hàng này đã được xử lý.", 409);
      }

      const now = new Date();

      if (action === "REJECT") {
        const updateRes = await tx.returnRequest.updateMany({
          where: { id: req.id, status: "PENDING" },
          data: {
            status: "REJECTED",
            rejectReason,
            processedAt: now,
            processedById: auth.user.id,
          },
        });
        if (updateRes.count !== 1) {
          throw new ReturnProcessError("Yêu cầu trả hàng này đã được xử lý.", 409);
        }

        // BR-RET-07: Đơn giữ nguyên trạng thái DELIVERED; tồn kho, thanh toán, Coupon, doanh thu không đổi
        return tx.returnRequest.findUnique({
          where: { id: req.id },
          include: { order: { include: { payment: true, items: true } } },
        });
      }

      // APPROVE:
      const updateRes = await tx.returnRequest.updateMany({
        where: { id: req.id, status: "PENDING" },
        data: {
          status: "APPROVED",
          processedAt: now,
          processedById: auth.user.id,
        },
      });
      if (updateRes.count !== 1) {
        throw new ReturnProcessError("Yêu cầu trả hàng này đã được xử lý.", 409);
      }

      const orderUpdate = await tx.order.updateMany({
        where: { id: req.orderId, status: "DELIVERED" },
        data: { status: "RETURNED" },
      });
      if (orderUpdate.count !== 1) {
        throw new ReturnProcessError("Không thể chuyển đơn hàng sang trạng thái này.", 409);
      }

      // BR-RET-11 & BR-PRD-17: Hoàn đúng số lượng tồn kho từng biến thể (kể cả vượt 1.000)
      for (const item of req.order.items) {
        await tx.productVariant.update({
          where: { id: item.variantId },
          data: { stock: { increment: item.quantity } },
        });
      }

      // BR-RET-12: Hoàn tiền mô phỏng theo tổng tiền khách đã thanh toán sau giảm giá
      if (req.order.payment) {
        await tx.payment.update({
          where: { id: req.order.payment.id },
          data: {
            status: "REFUNDED",
            refundedAt: now,
          },
        });
      }

      // BR-RET-13: KHÔNG hoàn lượt Coupon khi trả hàng thành công!
      // BR-RET-14: Đơn chuyển sang RETURNED nên tự động loại khỏi doanh thu theo ngày giao ban đầu!

      await tx.orderStatusHistory.create({
        data: {
          orderId: req.orderId,
          fromStatus: "DELIVERED",
          toStatus: "RETURNED",
          changedById: auth.user.id,
          changedByRole: auth.user.role,
          changedByName: auth.user.fullName,
          note: `Quản trị viên duyệt yêu cầu trả hàng (${req.requestCode}). Đã hoàn kho và hoàn tiền mô phỏng.`,
        },
      });

      return tx.returnRequest.findUnique({
        where: { id: req.id },
        include: { order: { include: { payment: true, items: true } } },
      });
    });

    return NextResponse.json({
      message:
        action === "APPROVE"
          ? "Đã duyệt yêu cầu trả hàng, hoàn kho và hoàn tiền mô phỏng."
          : "Đã từ chối yêu cầu trả hàng.",
      returnRequest: result,
    });
  } catch (err) {
    if (err instanceof ReturnProcessError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Không thể xử lý yêu cầu trả hàng." },
      { status: 500 }
    );
  }
}
