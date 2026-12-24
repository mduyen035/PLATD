import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { normalizeVietnameseText } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { validateCategoryName } from "@/lib/validation";

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole("ADMIN");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json(
      { error: "Không tìm thấy danh mục." },
      { status: 404 }
    );
  }

  try {
    const body = await request.json();
    const nameRes = validateCategoryName(body.name);
    if (!nameRes.ok) {
      return NextResponse.json({ error: nameRes.error }, { status: 400 });
    }

    const normalizedName = normalizeVietnameseText(nameRes.value);
    const duplicate = await prisma.category.findFirst({
      where: { normalizedName, id: { not: id } },
    });
    if (duplicate) {
      return NextResponse.json(
        { error: "Tên danh mục đã tồn tại." },
        { status: 409 }
      );
    }

    const category = await prisma.category.update({
      where: { id },
      data: { name: nameRes.value, normalizedName },
      include: { _count: { select: { products: true } } },
    });

    return NextResponse.json({
      message: "Cập nhật danh mục thành công.",
      category,
    });
  } catch {
    return NextResponse.json(
      { error: "Không thể cập nhật danh mục." },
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
  const existing = await prisma.category.findUnique({
    where: { id },
    include: { _count: { select: { products: true } } },
  });
  if (!existing) {
    return NextResponse.json(
      { error: "Không tìm thấy danh mục." },
      { status: 404 }
    );
  }

  // BR-PRD-03: Không được xóa danh mục đang chứa sản phẩm
  if (existing._count.products > 0) {
    return NextResponse.json(
      { error: "Không thể xóa danh mục đang chứa sản phẩm." },
      { status: 409 }
    );
  }

  await prisma.category.delete({ where: { id } });
  return NextResponse.json({ message: "Xóa danh mục thành công." });
}
