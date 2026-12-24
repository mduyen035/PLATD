import { NextRequest, NextResponse } from "next/server";
import { SIZE_MAX, SIZE_MIN } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { validateStrictInteger } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const q = sp.get("q")?.trim() ?? "";
  const categoryId = sp.get("categoryId")?.trim() ?? "";
  const minPriceRaw = sp.get("minPrice")?.trim() ?? "";
  const maxPriceRaw = sp.get("maxPrice")?.trim() ?? "";
  const sizeRaw = sp.get("size")?.trim() ?? "";

  // BR-SRC-04, BR-SRC-05, BR-SRC-06: Kiểm tra khoảng giá lọc
  let minPrice: number | null = null;
  let maxPrice: number | null = null;

  if (minPriceRaw !== "") {
    const parsed = validateStrictInteger(minPriceRaw);
    if (parsed === null || parsed < 0) {
      return NextResponse.json(
        { error: "Khoảng giá lọc không hợp lệ." },
        { status: 400 }
      );
    }
    minPrice = parsed;
  }

  if (maxPriceRaw !== "") {
    const parsed = validateStrictInteger(maxPriceRaw);
    if (parsed === null || parsed < 0) {
      return NextResponse.json(
        { error: "Khoảng giá lọc không hợp lệ." },
        { status: 400 }
      );
    }
    maxPrice = parsed;
  }

  if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) {
    return NextResponse.json(
      { error: "Khoảng giá lọc không hợp lệ." },
      { status: 400 }
    );
  }

  let size: number | null = null;
  if (sizeRaw !== "") {
    const parsed = validateStrictInteger(sizeRaw);
    if (parsed === null || parsed < SIZE_MIN || parsed > SIZE_MAX) {
      return NextResponse.json(
        { error: "Size phải là số nguyên từ 35 đến 44." },
        { status: 400 }
      );
    }
    size = parsed;
  }

  // BR-PRD-12: Chỉ hiển thị sản phẩm đang bán (ACTIVE) cho khách hàng
  const products = await prisma.product.findMany({
    where: {
      status: "ACTIVE",
      ...(categoryId ? { categoryId } : {}),
      ...(minPrice !== null || maxPrice !== null
        ? {
            price: {
              ...(minPrice !== null ? { gte: minPrice } : {}),
              ...(maxPrice !== null ? { lte: maxPrice } : {}),
            },
          }
        : {}),
      // BR-SRC-08: Khi lọc size, chỉ hiển thị sản phẩm có ít nhất một biến thể thuộc size đó còn hàng
      ...(size !== null
        ? {
            variants: {
              some: {
                size,
                stock: { gt: 0 },
              },
            },
          }
        : {}),
    },
    include: {
      category: { select: { id: true, code: true, name: true } },
      variants: {
        orderBy: [{ color: "asc" }, { size: "asc" }],
      },
    },
    orderBy: { code: "asc" },
  });

  // BR-SRC-01 & BR-SRC-02: Tìm kiếm một phần tên, không phân biệt hoa thường, CÓ phân biệt dấu tiếng Việt
  const lowerQuery = q.toLocaleLowerCase("vi-VN");
  const filtered = q
    ? products.filter((p) =>
        p.name.toLocaleLowerCase("vi-VN").includes(lowerQuery)
      )
    : products;

  const formatted = filtered.map((p) => {
    const totalStock = p.variants.reduce((sum, v) => sum + v.stock, 0);
    const colors = Array.from(new Set(p.variants.map((v) => v.color)));
    const availableSizes = Array.from(
      new Set(p.variants.filter((v) => v.stock > 0).map((v) => v.size))
    ).sort((a, b) => a - b);

    return {
      ...p,
      totalStock,
      outOfStock: totalStock <= 0,
      colors,
      availableSizes,
    };
  });

  return NextResponse.json({ products: formatted });
}
