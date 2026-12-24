import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { normalizeVietnameseText } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import {
  validateImageUrl,
  validatePrice,
  validateProductDescription,
  validateProductName,
} from "@/lib/validation";

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole("ADMIN");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const existing = await prisma.product.findUnique({
    where: { id },
    include: { _count: { select: { variants: true } } },
  });
  if (!existing) {
    return NextResponse.json(
      { error: "Không tìm thấy sản phẩm." },
      { status: 404 }
    );
  }

  try {
    const body = await request.json();

    // Cho phép chỉ đổi trạng thái (ngừng bán / mở bán lại) hoặc cập nhật đầy đủ
    if (body.toggleStatusOnly && (body.status === "ACTIVE" || body.status === "DISCONTINUED")) {
      if (body.status === "ACTIVE" && existing._count.variants === 0) {
        return NextResponse.json(
          { error: "Mỗi sản phẩm đang bán phải có ít nhất một biến thể." },
          { status: 400 }
        );
      }
      const updated = await prisma.product.update({
        where: { id },
        data: { status: body.status },
        include: { category: true, variants: true },
      });
      return NextResponse.json({
        message:
          body.status === "ACTIVE"
            ? "Đã mở bán lại sản phẩm."
            : "Đã chuyển sản phẩm sang trạng thái Ngừng bán.",
        product: updated,
      });
    }

    const nameRes = validateProductName(body.name);
    if (!nameRes.ok) {
      return NextResponse.json({ error: nameRes.error }, { status: 400 });
    }

    if (typeof body.categoryId !== "string" || !body.categoryId.trim()) {
      return NextResponse.json(
        { error: "Vui lòng chọn danh mục sản phẩm." },
        { status: 400 }
      );
    }

    const category = await prisma.category.findUnique({
      where: { id: body.categoryId },
    });
    if (!category) {
      return NextResponse.json(
        { error: "Danh mục không tồn tại." },
        { status: 400 }
      );
    }

    const descRes = validateProductDescription(body.description);
    if (!descRes.ok) {
      return NextResponse.json({ error: descRes.error }, { status: 400 });
    }

    const priceRes = validatePrice(body.price);
    if (!priceRes.ok) {
      return NextResponse.json({ error: priceRes.error }, { status: 400 });
    }

    const imageRes = validateImageUrl(body.imageUrl);
    if (!imageRes.ok) {
      return NextResponse.json({ error: imageRes.error }, { status: 400 });
    }

    const status = body.status === "DISCONTINUED" ? "DISCONTINUED" : "ACTIVE";
    if (status === "ACTIVE" && existing._count.variants === 0) {
      return NextResponse.json(
        { error: "Mỗi sản phẩm đang bán phải có ít nhất một biến thể." },
        { status: 400 }
      );
    }

    const normalizedName = normalizeVietnameseText(nameRes.value);
    const dupProduct = await prisma.product.findFirst({
      where: { categoryId: category.id, normalizedName, id: { not: id } },
    });
    if (dupProduct) {
      return NextResponse.json(
        { error: "Tên sản phẩm đã tồn tại trong danh mục này." },
        { status: 409 }
      );
    }

    // BR-PRD-16: Thay đổi giá sản phẩm không làm thay đổi giá của đơn hàng đã tạo
    const updated = await prisma.product.update({
      where: { id },
      data: {
        name: nameRes.value,
        normalizedName,
        categoryId: category.id,
        description: descRes.value,
        price: priceRes.value,
        imageUrl: imageRes.value,
        status,
      },
      include: {
        category: true,
        variants: { orderBy: [{ color: "asc" }, { size: "asc" }] },
      },
    });

    return NextResponse.json({
      message: "Cập nhật sản phẩm thành công.",
      product: updated,
    });
  } catch {
    return NextResponse.json(
      { error: "Không thể cập nhật sản phẩm." },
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
  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      variants: { select: { id: true } },
    },
  });
  if (!product) {
    return NextResponse.json(
      { error: "Không tìm thấy sản phẩm." },
      { status: 404 }
    );
  }

  // BR-PRD-13: Không được xóa cứng sản phẩm từng phát sinh đơn hàng
  const orderCount = await prisma.orderItem.count({
    where: { productId: id },
  });
  if (orderCount > 0) {
    return NextResponse.json(
      { error: "Sản phẩm đã phát sinh đơn hàng, vui lòng chuyển sang Ngừng bán." },
      { status: 409 }
    );
  }

  // BR-PRD-14: Không được xóa cứng sản phẩm đang nằm trong giỏ hàng
  const variantIds = product.variants.map((v) => v.id);
  if (variantIds.length > 0) {
    const cartCount = await prisma.cartItem.count({
      where: { variantId: { in: variantIds } },
    });
    if (cartCount > 0) {
      return NextResponse.json(
        { error: "Sản phẩm đang có trong giỏ hàng của khách hàng." },
        { status: 409 }
      );
    }
  }

  // BR-PRD-15: Xóa cứng sản phẩm không có dữ liệu liên quan
  await prisma.product.delete({ where: { id } });
  return NextResponse.json({ message: "Xóa sản phẩm thành công." });
}
