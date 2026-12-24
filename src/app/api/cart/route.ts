import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireRole("CUSTOMER");
  if (auth.error) return auth.error;

  const cart = await prisma.cart.findUnique({
    where: { userId: auth.user.id },
    include: {
      items: {
        orderBy: { createdAt: "asc" },
        include: {
          variant: {
            include: {
              product: {
                include: { category: { select: { name: true } } },
              },
            },
          },
        },
      },
    },
  });

  if (!cart || cart.items.length === 0) {
    return NextResponse.json(
      {
        items: [],
        subtotal: 0,
        totalQuantity: 0,
        warnings: [],
        hasBlockingIssues: false,
        hasPriceChanges: false,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const warnings: string[] = [];
  let hasBlockingIssues = false;
  let hasPriceChanges = false;
  let subtotal = 0;
  let totalQuantity = 0;

  const items = cart.items.map((item) => {
    const product = item.variant.product;
    const currentPrice = product.price;
    const isDiscontinued = product.status !== "ACTIVE";
    const exceedsStock = item.quantity > item.variant.stock;
    const outOfStock = item.variant.stock <= 0;
    const priceChanged = item.priceSnapshot !== currentPrice;

    if (isDiscontinued) {
      hasBlockingIssues = true;
      warnings.push(
        `Sản phẩm "${product.name}" không còn được kinh doanh. Vui lòng xóa khỏi giỏ hàng.`
      );
    } else if (exceedsStock) {
      hasBlockingIssues = true;
      warnings.push(
        `Sản phẩm "${product.name}" (${item.variant.color}, size ${item.variant.size}) vượt quá tồn kho hiện có (Kho: ${item.variant.stock}). Vui lòng điều chỉnh số lượng.`
      );
    }

    if (priceChanged) {
      hasPriceChanges = true;
    }

    const lineTotal = currentPrice * item.quantity;
    subtotal += lineTotal;
    totalQuantity += item.quantity;

    return {
      id: item.id,
      variantId: item.variantId,
      productId: product.id,
      productCode: product.code,
      productName: product.name,
      categoryName: product.category.name,
      imageUrl: product.imageUrl,
      color: item.variant.color,
      size: item.variant.size,
      sku: item.variant.sku,
      unitPrice: currentPrice,
      previousPrice: item.priceSnapshot,
      priceChanged,
      quantity: item.quantity,
      stock: item.variant.stock,
      isDiscontinued,
      exceedsStock,
      outOfStock,
      lineTotal,
    };
  });

  if (hasPriceChanges) {
    warnings.unshift("Giá sản phẩm đã thay đổi. Vui lòng kiểm tra lại.");
  }

  return NextResponse.json(
    {
      items,
      subtotal,
      totalQuantity,
      warnings,
      hasBlockingIssues,
      hasPriceChanges,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
