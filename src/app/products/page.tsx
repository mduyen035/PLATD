"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, RotateCcw } from "lucide-react";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { ProductCard, type ProductCardItem } from "@/components/ProductCard";
import { ALL_SIZES } from "@/lib/constants";

interface CategoryItem {
  id: string;
  code: string;
  name: string;
}

function ProductsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [products, setProducts] = useState<ProductCardItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [q, setQ] = useState(searchParams.get("q") ?? "");
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [minPrice, setMinPrice] = useState(searchParams.get("minPrice") ?? "");
  const [maxPrice, setMaxPrice] = useState(searchParams.get("maxPrice") ?? "");
  const [size, setSize] = useState(searchParams.get("size") ?? "");
  const [showFiltersMobile, setShowFiltersMobile] = useState(false);

  // Load categories first & resolve ?category=CAT-01 or ?categoryId=
  useEffect(() => {
    let active = true;
    fetch("/api/categories")
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        const cats: CategoryItem[] = data.categories ?? [];
        setCategories(cats);

        const catCode = searchParams.get("category");
        const catIdParam = searchParams.get("categoryId");
        if (catIdParam) {
          setSelectedCategoryId(catIdParam);
        } else if (catCode) {
          const found = cats.find((c) => c.code === catCode);
          if (found) setSelectedCategoryId(found.id);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [searchParams]);

  const fetchProducts = useCallback(
    async (params: {
      q: string;
      categoryId: string;
      minPrice: string;
      maxPrice: string;
      size: string;
    }) => {
      setErrorMsg(null);

      // Client-side pre-validation matching BR-SRC-05 & BR-SRC-06
      const minTrim = params.minPrice.trim();
      const maxTrim = params.maxPrice.trim();
      if (minTrim !== "" && !/^\d+$/.test(minTrim)) {
        setErrorMsg("Khoảng giá lọc không hợp lệ.");
        setProducts([]);
        setLoading(false);
        return;
      }
      if (maxTrim !== "" && !/^\d+$/.test(maxTrim)) {
        setErrorMsg("Khoảng giá lọc không hợp lệ.");
        setProducts([]);
        setLoading(false);
        return;
      }
      if (minTrim !== "" && maxTrim !== "" && Number(minTrim) > Number(maxTrim)) {
        setErrorMsg("Khoảng giá lọc không hợp lệ.");
        setProducts([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const qs = new URLSearchParams();
        if (params.q.trim()) qs.set("q", params.q.trim());
        if (params.categoryId) qs.set("categoryId", params.categoryId);
        if (minTrim !== "") qs.set("minPrice", minTrim);
        if (maxTrim !== "") qs.set("maxPrice", maxTrim);
        if (params.size) qs.set("size", params.size);

        const res = await fetch(`/api/products?${qs.toString()}`, {
          cache: "no-store",
        });
        const data = await res.json();
        if (!res.ok) {
          setErrorMsg(data.error ?? "Không thể tải danh sách sản phẩm.");
          setProducts([]);
        } else {
          setProducts(data.products ?? []);
        }
      } catch {
        setErrorMsg("Không thể tải danh sách sản phẩm.");
      } finally {
        setLoading(false);
      }
    },
    []
  );

  // Sync URL query param `q` changes from header search
  useEffect(() => {
    setQ(searchParams.get("q") ?? "");
  }, [searchParams]);

  useEffect(() => {
    const catCode = searchParams.get("category");
    if (catCode && categories.length === 0) return;
    fetchProducts({ q, categoryId: selectedCategoryId, minPrice, maxPrice, size });
  }, [fetchProducts, q, selectedCategoryId, minPrice, maxPrice, size, categories.length, searchParams]);

  const handleApplyFilter = (e: React.FormEvent) => {
    e.preventDefault();
    fetchProducts({ q, categoryId: selectedCategoryId, minPrice, maxPrice, size });
  };

  const handleReset = () => {
    setQ("");
    setSelectedCategoryId("");
    setMinPrice("");
    setMaxPrice("");
    setSize("");
    setErrorMsg(null);
    router.replace("/products");
  };

  return (
    <main className="mx-auto max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-chocolate/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-gold">
            PLATD Collection
          </p>
          <h1 className="mt-1 font-serif text-3xl font-medium text-chocolate-dark">
            Bộ sưu tập giày dép
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowFiltersMobile(!showFiltersMobile)}
          className="btn-secondary self-start sm:hidden"
        >
          <SlidersHorizontal className="h-4 w-4" />
          {showFiltersMobile ? "Ẩn bộ lọc" : "Hiện bộ lọc"}
        </button>
      </div>

      {/* Filter Form */}
      <form
        onSubmit={handleApplyFilter}
        className={`mt-6 rounded-2xl border border-chocolate/10 bg-white p-4 sm:p-5 ${
          showFiltersMobile ? "block" : "hidden sm:block"
        }`}
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-12">
          {/* Search */}
          <div className="lg:col-span-4">
            <label className="mb-1.5 block text-xs font-medium text-chocolate/75">
              Tìm theo tên sản phẩm
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-chocolate/40" />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Nhập tên sản phẩm (có phân biệt dấu)..."
                className="input-luxury pl-9"
              />
            </div>
          </div>

          {/* Category */}
          <div className="lg:col-span-2">
            <label className="mb-1.5 block text-xs font-medium text-chocolate/75">
              Danh mục
            </label>
            <select
              value={selectedCategoryId}
              onChange={(e) => setSelectedCategoryId(e.target.value)}
              className="input-luxury"
            >
              <option value="">Tất cả danh mục</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          {/* Price Range */}
          <div className="lg:col-span-2">
            <label className="mb-1.5 block text-xs font-medium text-chocolate/75">
              Giá từ (VNĐ)
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              placeholder="VD: 1000000"
              className="input-luxury"
            />
          </div>

          <div className="lg:col-span-2">
            <label className="mb-1.5 block text-xs font-medium text-chocolate/75">
              Giá đến (VNĐ)
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="VD: 3000000"
              className="input-luxury"
            />
          </div>

          {/* Size */}
          <div className="lg:col-span-2">
            <label className="mb-1.5 block text-xs font-medium text-chocolate/75">
              Kích thước (Size)
            </label>
            <select
              value={size}
              onChange={(e) => setSize(e.target.value)}
              className="input-luxury"
            >
              <option value="">Tất cả size</option>
              {ALL_SIZES.map((s) => (
                <option key={s} value={String(s)}>
                  Size {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-chocolate/10 pt-4">
          <p className="text-xs text-chocolate/60">
            Kết hợp nhiều điều kiện lọc cùng lúc (AND). Lọc theo size chỉ hiển thị sản
            phẩm còn tồn kho ở size đó.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="btn-secondary px-4 py-2 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Đặt lại
            </button>
            <button type="submit" className="btn-primary px-5 py-2 text-xs">
              Áp dụng lọc
            </button>
          </div>
        </div>
      </form>

      {/* Error Message */}
      {errorMsg && (
        <div
          role="alert"
          className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {errorMsg}
        </div>
      )}

      {/* Results Count */}
      {!loading && !errorMsg && (
        <p className="mt-6 text-sm text-chocolate/70">
          Hiển thị <strong className="text-chocolate">{products.length}</strong> sản phẩm
        </p>
      )}

      {/* Product Grid */}
      {loading ? (
        <div className="mt-6 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="aspect-[3/4] animate-pulse rounded-2xl bg-ivory-warm"
            />
          ))}
        </div>
      ) : !errorMsg && products.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-chocolate/10 bg-white px-6 py-16 text-center">
          <p className="font-serif text-xl text-chocolate-dark">
            Không tìm thấy sản phẩm phù hợp.
          </p>
          <p className="mt-2 text-sm text-chocolate/65">
            Vui lòng thử lại với từ khóa hoặc điều kiện lọc khác.
          </p>
          <button type="button" onClick={handleReset} className="btn-secondary mt-5">
            Xem tất cả sản phẩm
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </main>
  );
}

export default function ProductsPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <Suspense
        fallback={
          <div className="mx-auto max-w-7xl flex-1 px-4 py-12 text-sm text-chocolate/60">
            Đang tải danh sách sản phẩm...
          </div>
        }
      >
        <ProductsContent />
      </Suspense>
      <Footer />
    </div>
  );
}
