import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { validateCouponForUser } from "@/lib/coupon";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  const auth = await requireRole("CUSTOMER");
  if (auth.error) return auth.error;

  try {
    const body = await request.json();

    const cart = await prisma.cart.findUnique({
      where: { userId: auth.user.id },
      include: {
        items: {
          include: { variant: { include: { product: true } } },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      return NextResponse.json(
        { error: "Chưa có sản phẩm nào trong giỏ hàng." },
        { status: 400 }
      );
    }

    const subtotal = cart.items.reduce(
      (sum, item) => sum + item.variant.product.price * item.quantity,
      0
    );

    // BR-CP-11: Áp dụng mã tại trang thanh toán CHƯA làm giảm lượt sử dụng
    const result = await validateCouponForUser({
      db: prisma,
      rawCode: body.code,
      userId: auth.user.id,
      subtotal,
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error, step: result.step },
        { status: 400 }
      );
    }

    return NextResponse.json({
      message: result.message,
      coupon: {
        id: result.promotion.id,
        code: result.promotion.code,
        discountPercent: result.promotion.discountPercent,
        minOrderValue: result.promotion.minOrderValue,
      },
      subtotal,
      discountAmount: result.discountAmount,
      totalAmount: result.totalAmount,
    });
  } catch {
    return NextResponse.json(
      { error: "Không thể kiểm tra mã giảm giá." },
      { status: 500 }
    );
  }
}
