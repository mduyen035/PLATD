import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

class StatusError extends Error {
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
    const targetStatus = body.status;

    // Bảng chuyển trạng thái hợp lệ cho Admin tại API này:
    // PENDING -> CONFIRMED (Xác nhận đơn)
    // CONFIRMED -> SHIPPING (Chuyển sang đang giao)
    // (Hủy đơn dùng /api/orders/[id]/cancel, Duyệt trả hàng dùng /api/admin/returns/[id]/process)
    if (targetStatus !== "CONFIRMED" && targetStatus !== "SHIPPING") {
      return NextResponse.json(
        { error: "Không thể chuyển đơn hàng sang trạng thái này." },
        { status: 400 }
      );
    }

    const expectedCurrent = targetStatus === "CONFIRMED" ? "PENDING" : "CONFIRMED";

    const updatedOrder = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({ where: { id } });
      if (!order) {
        throw new StatusError("Không tìm thấy đơn hàng.", 404);
      }

      if (order.status !== expectedCurrent) {
        throw new StatusError("Không thể chuyển đơn hàng sang trạng thái này.", 400);
      }

      const res = await tx.order.updateMany({
        where: { id: order.id, status: expectedCurrent },
        data: { status: targetStatus },
      });

      if (res.count !== 1) {
        throw new StatusError("Không thể chuyển đơn hàng sang trạng thái này.", 409);
      }

      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          fromStatus: expectedCurrent,
          toStatus: targetStatus,
          changedById: auth.user.id,
          changedByRole: auth.user.role,
          changedByName: auth.user.fullName,
          note:
            targetStatus === "CONFIRMED"
              ? "Quản trị viên xác nhận đơn hàng."
              : "Quản trị viên chuyển đơn hàng sang trạng thái đang giao.",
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
      message:
        targetStatus === "CONFIRMED"
          ? "Đã xác nhận đơn hàng."
          : "Đã chuyển đơn hàng sang trạng thái Đang giao.",
      order: updatedOrder,
    });
  } catch (err) {
    if (err instanceof StatusError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Không thể cập nhật trạng thái đơn hàng." },
      { status: 500 }
    );
  }
}
