import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  validateColor,
  validateManualStock,
  validateSize,
} from "@/lib/validation";

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole("ADMIN");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const existing = await prisma.productVariant.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json(
      { error: "Không tìm thấy biến thể." },
      { status: 404 }
    );
  }

  try {
    const body = await request.json();
    const colorRes =
      body.color !== undefined
        ? validateColor(body.color)
        : { ok: true as const, value: existing.color };
    if (!colorRes.ok) {
      return NextResponse.json({ error: colorRes.error }, { status: 400 });
    }

    const sizeRes =
      body.size !== undefined
        ? validateSize(body.size)
        : { ok: true as const, value: existing.size };
    if (!sizeRes.ok) {
      return NextResponse.json({ error: sizeRes.error }, { status: 400 });
    }

    // BR-PRD-17: Nhập/sửa kho thủ công từ 0 đến 1.000
    const stockRes = validateManualStock(body.stock);
    if (!stockRes.ok) {
      return NextResponse.json({ error: stockRes.error }, { status: 400 });
    }

    if (colorRes.value !== existing.color || sizeRes.value !== existing.size) {
      const dup = await prisma.productVariant.findFirst({
        where: {
          productId: existing.productId,
          color: colorRes.value,
          size: sizeRes.value,
          id: { not: id },
        },
      });
      if (dup) {
        return NextResponse.json(
          { error: "Biến thể sản phẩm đã tồn tại." },
          { status: 409 }
        );
      }
    }

    const variant = await prisma.productVariant.update({
      where: { id },
      data: {
        color: colorRes.value,
        size: sizeRes.value,
        stock: stockRes.value,
      },
    });

    return NextResponse.json({
      message: "Cập nhật biến thể thành công.",
      variant,
    });
  } catch {
    return NextResponse.json(
      { error: "Không thể cập nhật biến thể." },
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
  const variant = await prisma.productVariant.findUnique({
    where: { id },
    include: {
      product: {
        include: { _count: { select: { variants: true } } },
      },
    },
  });
  if (!variant) {
    return NextResponse.json(
      { error: "Không tìm thấy biến thể." },
      { status: 404 }
    );
  }

  // BR-PRD-13
  const orderCount = await prisma.orderItem.count({ where: { variantId: id } });
  if (orderCount > 0) {
    return NextResponse.json(
      { error: "Sản phẩm đã phát sinh đơn hàng, vui lòng chuyển sang Ngừng bán." },
      { status: 409 }
    );
  }

  // BR-PRD-14
  const cartCount = await prisma.cartItem.count({ where: { variantId: id } });
  if (cartCount > 0) {
    return NextResponse.json(
      { error: "Sản phẩm đang có trong giỏ hàng của khách hàng." },
      { status: 409 }
    );
  }

  // BR-PRD-05
  if (variant.product.status === "ACTIVE" && variant.product._count.variants <= 1) {
    return NextResponse.json(
      { error: "Mỗi sản phẩm đang bán phải có ít nhất một biến thể." },
      { status: 409 }
    );
  }

  await prisma.productVariant.delete({ where: { id } });
  return NextResponse.json({ message: "Xóa biến thể thành công." });
}
