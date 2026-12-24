import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { validateCouponPayload } from "@/lib/validation";

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole("ADMIN");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const existing = await prisma.promotion.findUnique({
    where: { id },
    include: { _count: { select: { usages: true } } },
  });
  if (!existing) {
    return NextResponse.json(
      { error: "Không tìm thấy mã giảm giá." },
      { status: 404 }
    );
  }

  try {
    const body = await request.json();

    // Chỉ thay đổi trạng thái hoạt động / vô hiệu hóa (áp dụng được cho cả mã đã phát sinh giao dịch theo Thẻ 4)
    if (body.toggleStatusOnly && (body.status === "ACTIVE" || body.status === "DISABLED")) {
      const updated = await prisma.promotion.update({
        where: { id },
        data: { status: body.status },
      });
      return NextResponse.json({
        message:
          body.status === "ACTIVE"
            ? "Đã kích hoạt mã giảm giá."
            : "Đã vô hiệu hóa mã giảm giá.",
        coupon: updated,
      });
    }

    // BR-CP-17: Coupon đã phát sinh giao dịch không được sửa nội dung
    if (existing._count.usages > 0) {
      return NextResponse.json(
        {
          error:
            "Mã giảm giá đã phát sinh giao dịch, không được sửa nội dung. Bạn chỉ có thể thay đổi trạng thái.",
        },
        { status: 409 }
      );
    }

    const res = validateCouponPayload(body);
    if (!res.ok) {
      return NextResponse.json({ error: res.error }, { status: 400 });
    }

    const dup = await prisma.promotion.findFirst({
      where: { code: res.value.code, id: { not: id } },
    });
    if (dup) {
      return NextResponse.json(
        { error: "Mã giảm giá đã tồn tại." },
        { status: 409 }
      );
    }

    const updated = await prisma.promotion.update({
      where: { id },
      data: res.value,
    });

    return NextResponse.json({
      message: "Cập nhật mã giảm giá thành công.",
      coupon: updated,
    });
  } catch {
    return NextResponse.json(
      { error: "Không thể cập nhật mã giảm giá." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole("ADMIN");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const existing = await prisma.promotion.findUnique({
    where: { id },
    include: { _count: { select: { usages: true } } },
  });
  if (!existing) {
    return NextResponse.json(
      { error: "Không tìm thấy mã giảm giá." },
      { status: 404 }
    );
  }

  // BR-CP-17: Coupon đã phát sinh giao dịch không được xóa
  if (existing._count.usages > 0) {
    return NextResponse.json(
      { error: "Mã giảm giá đã phát sinh giao dịch, không thể xóa." },
      { status: 409 }
    );
  }

  await prisma.promotion.delete({ where: { id } });
  return NextResponse.json({ message: "Xóa mã giảm giá thành công." });
}
