"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { SlidersHorizontal } from "lucide-react";
import { ProductCard, type ProductCardItem } from "./ProductCard";

interface CategoryItem {
  id: string;
  code: string;
  name: string;
}

export function HomeFeaturedSection({
  categories,
  products,
}: {
  categories: CategoryItem[];
  products: ProductCardItem[];
}) {
  const [selectedCat, setSelectedCat] = useState<string>("ALL");

  const filtered = useMemo(() => {
    const list =
      selectedCat === "ALL"
        ? products
        : products.filter((p) => p.category.code === selectedCat);
    return list.slice(0, 8);
  }, [products, selectedCat]);

  return (
    <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-serif text-2xl font-medium text-chocolate-dark sm:text-3xl">
          Thiết kế nổi bật
        </h2>
        <Link
          href="/products"
          title="Tìm kiếm & lọc sản phẩm"
          className="flex items-center gap-2 rounded-full border border-chocolate/15 bg-white px-3.5 py-2 text-xs font-medium text-chocolate transition-colors hover:border-chocolate hover:bg-ivory-warm sm:text-sm"
        >
          <SlidersHorizontal className="h-4 w-4" />
          <span className="hidden sm:inline">Bộ lọc &amp; Xem tất cả</span>
        </Link>
      </div>

      {/* Category Pills (matches mobile mockup) */}
      <div className="mt-5 flex items-center gap-2 overflow-x-auto pb-2">
        <button
          type="button"
          onClick={() => setSelectedCat("ALL")}
          className={`shrink-0 rounded-full px-4 py-2 text-xs font-medium transition-colors sm:text-sm ${
            selectedCat === "ALL"
              ? "bg-chocolate text-ivory"
              : "border border-chocolate/15 bg-white text-chocolate hover:border-chocolate/40"
          }`}
        >
          Tất cả
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSelectedCat(cat.code)}
            className={`shrink-0 rounded-full px-4 py-2 text-xs font-medium transition-colors sm:text-sm ${
              selectedCat === cat.code
                ? "bg-chocolate text-ivory"
                : "border border-chocolate/15 bg-white text-chocolate hover:border-chocolate/40"
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-chocolate/10 bg-white py-14 text-center text-sm text-chocolate/60">
          Không tìm thấy sản phẩm phù hợp.
        </div>
      ) : (
        <div className="mt-7 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}

      <div className="mt-10 text-center">
        <Link href="/products" className="btn-secondary">
          Khám phá toàn bộ bộ sưu tập ({products.length} thiết kế)
        </Link>
      </div>
    </section>
  );
}
