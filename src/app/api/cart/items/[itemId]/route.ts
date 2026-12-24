import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { validateQuantity } from "@/lib/validation";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ itemId: string }> }
) {
  const auth = await requireRole("CUSTOMER");
  if (auth.error) return auth.error;

  const { itemId } = await context.params;
  const item = await prisma.cartItem.findUnique({
    where: { id: itemId },
    include: {
      cart: true,
      variant: { include: { product: true } },
    },
  });

  if (!item || item.cart.userId !== auth.user.id) {
    return NextResponse.json(
      { error: "Không tìm thấy sản phẩm trong giỏ hàng." },
      { status: 404 }
    );
  }

  try {
    const body = await request.json();

    // BR-CART-03, BR-CART-04, BR-CART-13, BR-CART-19
    const qtyRes = validateQuantity(body.quantity);
    if (!qtyRes.ok) {
      return NextResponse.json({ error: qtyRes.error }, { status: 400 });
    }

    if (item.variant.product.status !== "ACTIVE") {
      return NextResponse.json(
        { error: "Sản phẩm không còn được kinh doanh." },
        { status: 400 }
      );
    }

    if (qtyRes.value > item.variant.stock) {
      return NextResponse.json(
        {
          error: `Số lượng vượt quá tồn kho hiện có (Kho: ${item.variant.stock}).`,
        },
        { status: 400 }
      );
    }

    await prisma.cartItem.update({
      where: { id: itemId },
      data: {
        quantity: qtyRes.value,
        priceSnapshot: item.variant.product.price,
      },
    });

    return NextResponse.json({ message: "Cập nhật số lượng thành công." });
  } catch {
    return NextResponse.json(
      { error: "Không thể cập nhật số lượng." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ itemId: string }> }
) {
  const auth = await requireRole("CUSTOMER");
  if (auth.error) return auth.error;

  const { itemId } = await context.params;
  const item = await prisma.cartItem.findUnique({
    where: { id: itemId },
    include: { cart: true },
  });

  if (!item || item.cart.userId !== auth.user.id) {
    return NextResponse.json(
      { error: "Không tìm thấy sản phẩm trong giỏ hàng." },
      { status: 404 }
    );
  }

  await prisma.cartItem.delete({ where: { id: itemId } });
  return NextResponse.json({ message: "Đã xóa sản phẩm khỏi giỏ hàng." });
}
