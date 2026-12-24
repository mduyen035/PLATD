import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { generateNextCategoryCode } from "@/lib/codes";
import { normalizeVietnameseText } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { validateCategoryName } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireRole("ADMIN");
  if (auth.error) return auth.error;

  const categories = await prisma.category.findMany({
    orderBy: { code: "asc" },
    include: {
      _count: { select: { products: true } },
    },
  });

  return NextResponse.json({ categories });
}

export async function POST(request: NextRequest) {
  const auth = await requireRole("ADMIN");
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const nameRes = validateCategoryName(body.name);
    if (!nameRes.ok) {
      return NextResponse.json({ error: nameRes.error }, { status: 400 });
    }

    const normalizedName = normalizeVietnameseText(nameRes.value);
    const exists = await prisma.category.findUnique({
      where: { normalizedName },
    });
    if (exists) {
      return NextResponse.json(
        { error: "Tên danh mục đã tồn tại." },
        { status: 409 }
      );
    }

    const code = await generateNextCategoryCode(prisma);
    const category = await prisma.category.create({
      data: {
        code,
        name: nameRes.value,
        normalizedName,
      },
      include: { _count: { select: { products: true } } },
    });

    return NextResponse.json(
      { message: "Thêm danh mục thành công.", category },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Không thể tạo danh mục." },
      { status: 500 }
    );
  }
}
