import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { generateNextProductCode, generateNextSkuCode } from "@/lib/codes";
import { normalizeVietnameseText } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import {
  validateColor,
  validateImageUrl,
  validateManualStock,
  validatePrice,
  validateProductDescription,
  validateProductName,
  validateSize,
} from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = await requireRole("ADMIN");
  if (auth.error) return auth.error;

  const q = request.nextUrl.searchParams.get("q")?.trim().toLocaleLowerCase("vi-VN") ?? "";
  const categoryId = request.nextUrl.searchParams.get("categoryId")?.trim() ?? "";
  const status = request.nextUrl.searchParams.get("status")?.trim() ?? "";

  const products = await prisma.product.findMany({
    where: {
      ...(categoryId ? { categoryId } : {}),
      ...(status === "ACTIVE" || status === "DISCONTINUED" ? { status } : {}),
    },
    include: {
      category: { select: { id: true, code: true, name: true } },
      variants: {
        orderBy: [{ color: "asc" }, { size: "asc" }],
      },
      _count: {
        select: { orderItems: true },
      },
    },
    orderBy: { code: "asc" },
  });

  const filtered = q
    ? products.filter(
        (p) =>
          p.name.toLocaleLowerCase("vi-VN").includes(q) ||
          p.code.toLocaleLowerCase("vi-VN").includes(q)
      )
    : products;

  return NextResponse.json({ products: filtered });
}

export async function POST(request: NextRequest) {
  const auth = await requireRole("ADMIN");
  if (auth.error) return auth.error;

  try {
    const body = await request.json();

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
    const rawVariants = Array.isArray(body.variants) ? body.variants : [];

    // BR-PRD-05: Mỗi sản phẩm đang bán phải có ít nhất một biến thể
    if (status === "ACTIVE" && rawVariants.length === 0) {
      return NextResponse.json(
        { error: "Mỗi sản phẩm đang bán phải có ít nhất một biến thể." },
        { status: 400 }
      );
    }

    // Validate từng biến thể & BR-PRD-06 (không trùng color + size)
    const validatedVariants: { color: string; size: number; stock: number }[] = [];
    const seenCombos = new Set<string>();

    for (const v of rawVariants) {
      const colorRes = validateColor(v.color);
      if (!colorRes.ok) {
        return NextResponse.json({ error: colorRes.error }, { status: 400 });
      }
      const sizeRes = validateSize(v.size);
      if (!sizeRes.ok) {
        return NextResponse.json({ error: sizeRes.error }, { status: 400 });
      }
      const stockRes = validateManualStock(v.stock);
      if (!stockRes.ok) {
        return NextResponse.json({ error: stockRes.error }, { status: 400 });
      }
      const key = `${colorRes.value}::${sizeRes.value}`;
      if (seenCombos.has(key)) {
        return NextResponse.json(
          { error: "Biến thể sản phẩm đã tồn tại." },
          { status: 409 }
        );
      }
      seenCombos.add(key);
      validatedVariants.push({
        color: colorRes.value,
        size: sizeRes.value,
        stock: stockRes.value,
      });
    }

    // BR-PRD-04: Không trùng tên sản phẩm trong cùng danh mục
    const normalizedName = normalizeVietnameseText(nameRes.value);
    const dupProduct = await prisma.product.findFirst({
      where: { categoryId: category.id, normalizedName },
    });
    if (dupProduct) {
      return NextResponse.json(
        { error: "Tên sản phẩm đã tồn tại trong danh mục này." },
        { status: 409 }
      );
    }

    const created = await prisma.$transaction(async (tx) => {
      const code = await generateNextProductCode(tx);
      const product = await tx.product.create({
        data: {
          code,
          name: nameRes.value,
          normalizedName,
          categoryId: category.id,
          description: descRes.value,
          price: priceRes.value,
          imageUrl: imageRes.value,
          status,
        },
      });

      const skuBaseRows = await tx.productVariant.findMany({ select: { sku: true } });
      let maxSku = 0;
      for (const r of skuBaseRows) {
        if (r.sku.startsWith("SKU")) {
          const n = parseInt(r.sku.slice(3), 10);
          if (!Number.isNaN(n) && n > maxSku) maxSku = n;
        }
      }

      for (const v of validatedVariants) {
        maxSku += 1;
        await tx.productVariant.create({
          data: {
            sku: `SKU${String(maxSku).padStart(3, "0")}`,
            productId: product.id,
            color: v.color,
            size: v.size,
            stock: v.stock,
          },
        });
      }

      return tx.product.findUnique({
        where: { id: product.id },
        include: { category: true, variants: true },
      });
    });

    return NextResponse.json(
      { message: "Thêm sản phẩm thành công.", product: created },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Không thể thêm sản phẩm." },
      { status: 500 }
    );
  }
}

// Keep unused helper reference clean
void generateNextSkuCode;
