"use client";

import React from "react";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { COLOR_SWATCH_MAP } from "@/lib/constants";
import { formatVND } from "@/lib/format";

export interface ProductCardItem {
  id: string;
  code: string;
  name: string;
  price: number;
  imageUrl: string;
  category: { id: string; code: string; name: string };
  totalStock?: number;
  outOfStock?: boolean;
  colors?: string[];
}

export function ProductCard({ product }: { product: ProductCardItem }) {
  const isOutOfStock = Boolean(product.outOfStock);

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-chocolate/10 bg-white transition-all duration-300 hover:border-chocolate/25 hover:shadow-[0_10px_30px_rgba(59,35,20,0.08)]">
      {/* Image Frame */}
      <div className="relative aspect-square overflow-hidden bg-ivory-warm">
        <Link href={`/products/${product.id}`} className="block h-full w-full">
          <img
            src={product.imageUrl}
            alt={product.name}
            className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 ${
              isOutOfStock ? "opacity-75 grayscale-[20%]" : ""
            }`}
          />
        </Link>

        {/* BR-PRD-10: Nhãn Hết hàng khi tổng tồn kho bằng 0 */}
        {isOutOfStock && (
          <span className="absolute left-3 top-3 rounded-full bg-chocolate-dark/90 px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-ivory">
            Hết hàng
          </span>
        )}

        {/* Icon giỏ hàng mở trang chi tiết để chọn màu & size (BR-CART-02) */}
        <Link
          href={`/products/${product.id}`}
          title="Chọn màu sắc và kích thước"
          aria-label={`Xem chi tiết và chọn màu size cho ${product.name}`}
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border border-chocolate/10 bg-white/95 text-chocolate shadow-sm transition-all hover:bg-chocolate hover:text-ivory"
        >
          <ShoppingBag className="h-4 w-4 stroke-[1.7]" />
        </Link>
      </div>

      {/* Details */}
      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.12em] text-chocolate/55">
            {product.category.name}
          </p>
          <Link
            href={`/products/${product.id}`}
            className="mt-1 block font-serif text-base font-medium text-chocolate-dark transition-colors group-hover:text-chocolate sm:text-lg"
          >
            {product.name}
          </Link>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <p className="text-sm font-semibold text-chocolate sm:text-base">
            {formatVND(product.price)}
          </p>
          {product.colors && product.colors.length > 0 && (
            <div className="flex items-center gap-1" title={product.colors.join(", ")}>
              {product.colors.slice(0, 4).map((color) => (
                <span
                  key={color}
                  className="h-3.5 w-3.5 rounded-full border border-chocolate/25"
                  style={{ backgroundColor: COLOR_SWATCH_MAP[color] ?? "#D8C3A5" }}
                  title={color}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
