import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { generateNextSkuCode } from "@/lib/codes";
import { prisma } from "@/lib/prisma";
import {
  validateColor,
  validateManualStock,
  validateSize,
} from "@/lib/validation";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole("ADMIN");
  if (auth.error) return auth.error;

  const { id: productId } = await context.params;
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) {
    return NextResponse.json(
      { error: "Không tìm thấy sản phẩm." },
      { status: 404 }
    );
  }

  try {
    const body = await request.json();
    const colorRes = validateColor(body.color);
    if (!colorRes.ok) {
      return NextResponse.json({ error: colorRes.error }, { status: 400 });
    }
    const sizeRes = validateSize(body.size);
    if (!sizeRes.ok) {
      return NextResponse.json({ error: sizeRes.error }, { status: 400 });
    }
    const stockRes = validateManualStock(body.stock);
    if (!stockRes.ok) {
      return NextResponse.json({ error: stockRes.error }, { status: 400 });
    }

    // BR-PRD-06: Không trùng ProductID + Color + Size
    const exists = await prisma.productVariant.findUnique({
      where: {
        productId_color_size: {
          productId,
          color: colorRes.value,
          size: sizeRes.value,
        },
      },
    });
    if (exists) {
      return NextResponse.json(
        { error: "Biến thể sản phẩm đã tồn tại." },
        { status: 409 }
      );
    }

    const sku = await generateNextSkuCode(prisma);
    const variant = await prisma.productVariant.create({
      data: {
        sku,
        productId,
        color: colorRes.value,
        size: sizeRes.value,
        stock: stockRes.value,
      },
    });

    return NextResponse.json(
      { message: "Thêm biến thể thành công.", variant },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Không thể thêm biến thể." },
      { status: 500 }
    );
  }
}
