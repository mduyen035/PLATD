import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { CART_MAX_LINES } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { validateQuantity } from "@/lib/validation";

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng." },
      { status: 401 }
    );
  }
  if (user.role !== "CUSTOMER") {
    return NextResponse.json(
      { error: "Chỉ tài khoản khách hàng mới được sử dụng giỏ hàng." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const productId = typeof body.productId === "string" ? body.productId.trim() : "";
    const color = typeof body.color === "string" ? body.color.trim() : "";
    const size = body.size;

    // BR-CART-02: Bắt buộc chọn màu và size
    if (!color) {
      return NextResponse.json(
        { error: "Vui lòng chọn màu sắc." },
        { status: 400 }
      );
    }
    if (size === undefined || size === null || size === "") {
      return NextResponse.json(
        { error: "Vui lòng chọn kích thước." },
        { status: 400 }
      );
    }

    const sizeNum = Number(size);
    if (!Number.isInteger(sizeNum)) {
      return NextResponse.json(
        { error: "Vui lòng chọn kích thước." },
        { status: 400 }
      );
    }

    // BR-CART-03 & BR-CART-04
    const qtyRes = validateQuantity(body.quantity ?? 1);
    if (!qtyRes.ok) {
      return NextResponse.json({ error: qtyRes.error }, { status: 400 });
    }
    const addQty = qtyRes.value;

    const product = await prisma.product.findUnique({
      where: { id: productId },
    });
    if (!product || product.status !== "ACTIVE") {
      return NextResponse.json(
        { error: "Sản phẩm không còn được kinh doanh." },
        { status: 400 }
      );
    }

    const variant = await prisma.productVariant.findUnique({
      where: {
        productId_color_size: {
          productId: product.id,
          color,
          size: sizeNum,
        },
      },
    });

    if (!variant) {
      return NextResponse.json(
        { error: "Không tìm thấy biến thể màu sắc và kích thước đã chọn." },
        { status: 404 }
      );
    }

    // BR-PRD-11: Không cho phép thêm biến thể hết hàng vào giỏ
    if (variant.stock <= 0) {
      return NextResponse.json(
        { error: "Sản phẩm hiện đã hết hàng." },
        { status: 400 }
      );
    }

    // Đảm bảo Customer có Cart
    const cart = await prisma.cart.upsert({
      where: { userId: user.id },
      update: {},
      create: { userId: user.id },
      include: { items: true },
    });

    const existingItem = cart.items.find((i) => i.variantId === variant.id);

    if (existingItem) {
      // BR-CART-06 & BR-CART-09: Cộng dồn số lượng kể cả khi giỏ đã đủ 20 dòng
      const newQty = existingItem.quantity + addQty;
      if (newQty > variant.stock) {
        return NextResponse.json(
          { error: `Số lượng vượt quá tồn kho hiện có (Kho: ${variant.stock}).` },
          { status: 400 }
        );
      }

      await prisma.cartItem.update({
        where: { id: existingItem.id },
        data: {
          quantity: newQty,
          priceSnapshot: product.price,
        },
      });
    } else {
      // BR-CART-08: Tối đa 20 dòng biến thể khác nhau
      if (cart.items.length >= CART_MAX_LINES) {
        return NextResponse.json(
          { error: "Giỏ hàng chỉ được chứa tối đa 20 loại sản phẩm." },
          { status: 400 }
        );
      }
      if (addQty > variant.stock) {
        return NextResponse.json(
          { error: `Số lượng vượt quá tồn kho hiện có (Kho: ${variant.stock}).` },
          { status: 400 }
        );
      }

      await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          variantId: variant.id,
          quantity: addQty,
          priceSnapshot: product.price,
        },
      });
    }

    const updatedItems = await prisma.cartItem.findMany({
      where: { cartId: cart.id },
      select: { quantity: true },
    });
    const cartCount = updatedItems.reduce((sum, i) => sum + i.quantity, 0);

    return NextResponse.json({
      message: "Đã thêm sản phẩm vào giỏ hàng.",
      cartCount,
    });
  } catch {
    return NextResponse.json(
      { error: "Không thể thêm sản phẩm vào giỏ hàng." },
      { status: 500 }
    );
  }
}
