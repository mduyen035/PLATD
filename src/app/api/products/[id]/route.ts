import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getCurrentUser();

  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      category: { select: { id: true, code: true, name: true } },
      variants: {
        orderBy: [{ color: "asc" }, { size: "asc" }],
      },
    },
  });

  if (!product) {
    return NextResponse.json(
      { error: "Không tìm thấy sản phẩm." },
      { status: 404 }
    );
  }

  // BR-PRD-12: Ẩn sản phẩm ngừng bán với khách hàng / khách vãng lai
  if (product.status !== "ACTIVE" && user?.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Sản phẩm không còn được kinh doanh." },
      { status: 404 }
    );
  }

  const totalStock = product.variants.reduce((sum, v) => sum + v.stock, 0);

  return NextResponse.json({
    product: {
      ...product,
      totalStock,
      outOfStock: totalStock <= 0,
    },
  });
}
