"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Check, Minus, Plus, ShoppingBag, Truck, RotateCcw } from "lucide-react";
import { useAuth } from "@/components/AuthContext";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { useToast } from "@/components/ToastContext";
import { COLOR_SWATCH_MAP } from "@/lib/constants";
import { formatVND } from "@/lib/format";

interface Variant {
  id: string;
  sku: string;
  color: string;
  size: number;
  stock: number;
}

interface ProductDetail {
  id: string;
  code: string;
  name: string;
  description: string | null;
  price: number;
  imageUrl: string;
  status: string;
  totalStock: number;
  outOfStock: boolean;
  category: { id: string; code: string; name: string };
  variants: Variant[];
}

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user, setCartCount } = useAuth();
  const { showToast } = useToast();

  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFoundError, setNotFoundError] = useState<string | null>(null);

  const [selectedColor, setSelectedColor] = useState<string>("");
  const [selectedSize, setSelectedSize] = useState<number | null>(null);
  const [quantityInput, setQuantityInput] = useState<string>("1");
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/products/${params.id}`, { cache: "no-store" })
      .then(async (res) => {
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setNotFoundError(data.error ?? "Không tìm thấy sản phẩm.");
          setProduct(null);
        } else {
          setProduct(data.product);
        }
      })
      .catch(() => {
        if (active) setNotFoundError("Không thể tải thông tin sản phẩm.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [params.id]);

  const colors = useMemo(() => {
    if (!product) return [];
    return Array.from(new Set(product.variants.map((v) => v.color)));
  }, [product]);

  const sizesForColor = useMemo(() => {
    if (!product) return [];
    if (!selectedColor) {
      const uniqueSizes = Array.from(new Set(product.variants.map((v) => v.size))).sort(
        (a, b) => a - b
      );
      return uniqueSizes.map((s) => ({
        size: s,
        stock: product.variants
          .filter((v) => v.size === s)
          .reduce((sum, v) => sum + v.stock, 0),
      }));
    }
    return product.variants
      .filter((v) => v.color === selectedColor)
      .sort((a, b) => a.size - b.size)
      .map((v) => ({ size: v.size, stock: v.stock }));
  }, [product, selectedColor]);

  const selectedVariant = useMemo(() => {
    if (!product || !selectedColor || selectedSize === null) return null;
    return (
      product.variants.find(
        (v) => v.color === selectedColor && v.size === selectedSize
      ) ?? null
    );
  }, [product, selectedColor, selectedSize]);

  const handleSelectColor = (color: string) => {
    setSelectedColor(color);
    setFormError(null);
    if (selectedSize !== null && product) {
      const stillExists = product.variants.some(
        (v) => v.color === color && v.size === selectedSize
      );
      if (!stillExists) setSelectedSize(null);
    }
  };

  const handleAddToCart = async () => {
    setFormError(null);

    if (!user) {
      showToast("Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng.", "info");
      router.push(`/login?redirect=/products/${params.id}`);
      return;
    }

    if (user.role === "ADMIN") {
      setFormError("Tài khoản Quản trị viên không sử dụng chức năng mua hàng.");
      return;
    }

    if (!selectedColor) {
      setFormError("Vui lòng chọn màu sắc.");
      return;
    }

    if (selectedSize === null) {
      setFormError("Vui lòng chọn kích thước.");
      return;
    }

    if (!selectedVariant || selectedVariant.stock <= 0) {
      setFormError("Sản phẩm hiện đã hết hàng.");
      return;
    }

    const trimmedQty = quantityInput.trim();
    if (!/^\d+$/.test(trimmedQty) || Number(trimmedQty) <= 0) {
      setFormError("Số lượng phải là số nguyên lớn hơn 0.");
      return;
    }
    const qty = Number(trimmedQty);
    if (qty > selectedVariant.stock) {
      setFormError(`Số lượng vượt quá tồn kho hiện có (Kho: ${selectedVariant.stock}).`);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/cart/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product?.id,
          color: selectedColor,
          size: selectedSize,
          quantity: qty,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          showToast(data.error ?? "Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng.", "info");
          router.push(`/login?redirect=/products/${params.id}`);
          return;
        }
        setFormError(data.error ?? "Không thể thêm sản phẩm vào giỏ hàng.");
        return;
      }
      if (typeof data.cartCount === "number") {
        setCartCount(data.cartCount);
      }
      showToast("Đã thêm sản phẩm vào giỏ hàng.", "success");
    } catch {
      setFormError("Không thể kết nối đến máy chủ.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <Link
          href="/products"
          className="inline-flex items-center gap-1.5 text-sm text-chocolate/70 hover:text-chocolate"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại danh sách sản phẩm
        </Link>

        {loading ? (
          <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-2">
            <div className="aspect-square animate-pulse rounded-2xl bg-ivory-warm" />
            <div className="space-y-4">
              <div className="h-8 w-2/3 animate-pulse rounded bg-ivory-warm" />
              <div className="h-6 w-1/3 animate-pulse rounded bg-ivory-warm" />
              <div className="h-24 animate-pulse rounded bg-ivory-warm" />
            </div>
          </div>
        ) : notFoundError || !product ? (
          <div className="mt-10 rounded-2xl border border-chocolate/10 bg-white px-6 py-16 text-center">
            <p className="font-serif text-xl text-chocolate-dark">
              {notFoundError ?? "Không tìm thấy sản phẩm."}
            </p>
            <Link href="/products" className="btn-primary mt-5">
              Xem các sản phẩm khác
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
            {/* Image */}
            <div className="lg:col-span-6">
              <div className="relative overflow-hidden rounded-2xl border border-chocolate/10 bg-ivory-warm">
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  className="aspect-square w-full object-cover"
                />
                {product.outOfStock && (
                  <span className="absolute left-4 top-4 rounded-full bg-chocolate-dark/90 px-4 py-1.5 text-xs font-medium uppercase tracking-wider text-ivory">
                    Hết hàng
                  </span>
                )}
              </div>
            </div>

            {/* Info & Variant Selection */}
            <div className="flex flex-col lg:col-span-6">
              <div className="flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-gold">
                <span>{product.category.name}</span>
                <span>•</span>
                <span>{product.code}</span>
              </div>

              <h1 className="mt-2 font-serif text-3xl font-medium text-chocolate-dark sm:text-4xl">
                {product.name}
              </h1>

              <p className="mt-4 text-2xl font-semibold text-chocolate">
                {formatVND(product.price)}
              </p>

              {product.description && (
                <p className="mt-4 text-sm leading-relaxed text-chocolate/75 sm:text-base">
                  {product.description}
                </p>
              )}

              <div className="my-6 border-t border-chocolate/10" />

              {/* Color Selection */}
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-chocolate-dark">
                    Màu sắc{" "}
                    {selectedColor && (
                      <span className="font-normal text-chocolate/70">
                        — {selectedColor}
                      </span>
                    )}
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2.5">
                  {colors.map((color) => {
                    const active = selectedColor === color;
                    return (
                      <button
                        key={color}
                        type="button"
                        onClick={() => handleSelectColor(color)}
                        className={`flex items-center gap-2 rounded-lg border px-3.5 py-2 text-sm transition-all ${
                          active
                            ? "border-chocolate bg-chocolate text-ivory"
                            : "border-chocolate/20 bg-white text-chocolate hover:border-chocolate"
                        }`}
                      >
                        <span
                          className="h-4 w-4 rounded-full border border-black/20"
                          style={{
                            backgroundColor: COLOR_SWATCH_MAP[color] ?? "#D8C3A5",
                          }}
                        />
                        {color}
                        {active && <Check className="h-3.5 w-3.5" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Size Selection */}
              <div className="mt-6">
                <span className="text-sm font-medium text-chocolate-dark">
                  Kích thước (Size 35–44)
                </span>
                <div className="mt-3 flex flex-wrap gap-2.5">
                  {sizesForColor.map(({ size, stock }) => {
                    const active = selectedSize === size;
                    const oos = selectedColor !== "" && stock <= 0;
                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => {
                          setSelectedSize(size);
                          setFormError(null);
                        }}
                        className={`min-w-[56px] rounded-lg border px-3.5 py-2 text-sm font-medium transition-all ${
                          active
                            ? "border-chocolate bg-chocolate text-ivory"
                            : oos
                            ? "border-chocolate/15 bg-ivory-warm text-chocolate/40 line-through"
                            : "border-chocolate/20 bg-white text-chocolate hover:border-chocolate"
                        }`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Live Stock Status */}
              <div className="mt-5 rounded-xl bg-ivory-warm/80 px-4 py-3 text-sm">
                {selectedVariant ? (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-chocolate/75">
                      Mã biến thể: <strong>{selectedVariant.sku}</strong>
                    </span>
                    {selectedVariant.stock > 0 ? (
                      <span className="font-medium text-emerald-700">
                        Còn hàng ({selectedVariant.stock} đôi)
                      </span>
                    ) : (
                      <span className="font-medium text-red-700">Hết hàng</span>
                    )}
                  </div>
                ) : (
                  <span className="text-chocolate/65">
                    Vui lòng chọn màu sắc và kích thước để xem tồn kho chi tiết.
                  </span>
                )}
              </div>

              {/* Quantity & Add to Cart */}
              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="flex items-center rounded-lg border border-chocolate/20 bg-white">
                  <button
                    type="button"
                    onClick={() => {
                      const cur = parseInt(quantityInput, 10) || 1;
                      setQuantityInput(String(Math.max(1, cur - 1)));
                      setFormError(null);
                    }}
                    className="px-3.5 py-2.5 text-chocolate hover:bg-ivory-warm"
                    aria-label="Giảm số lượng"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={quantityInput}
                    onChange={(e) => {
                      setQuantityInput(e.target.value);
                      setFormError(null);
                    }}
                    aria-label="Số lượng"
                    className="w-16 border-x border-chocolate/15 py-2 text-center text-sm font-medium text-chocolate-dark focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const cur = parseInt(quantityInput, 10) || 0;
                      setQuantityInput(String(cur + 1));
                      setFormError(null);
                    }}
                    className="px-3.5 py-2.5 text-chocolate hover:bg-ivory-warm"
                    aria-label="Tăng số lượng"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={
                    submitting ||
                    product.outOfStock ||
                    (selectedVariant !== null && selectedVariant.stock <= 0)
                  }
                  className="btn-primary flex-1 py-3 text-sm"
                >
                  <ShoppingBag className="h-4 w-4" />
                  {product.outOfStock ||
                  (selectedVariant !== null && selectedVariant.stock <= 0)
                    ? "Hết hàng"
                    : submitting
                    ? "Đang thêm..."
                    : "Thêm vào giỏ hàng"}
                </button>
              </div>

              {formError && (
                <p role="alert" className="mt-3 text-sm font-medium text-red-700">
                  {formError}
                </p>
              )}

              {/* Store Guarantees */}
              <div className="mt-8 grid grid-cols-1 gap-3 border-t border-chocolate/10 pt-6 sm:grid-cols-2">
                <div className="flex items-start gap-3 text-xs text-chocolate/75">
                  <Truck className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                  <div>
                    <p className="font-medium text-chocolate-dark">
                      Miễn phí vận chuyển (0đ)
                    </p>
                    <p className="mt-0.5">Áp dụng cho mọi đơn hàng trên toàn quốc.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 text-xs text-chocolate/75">
                  <RotateCcw className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                  <div>
                    <p className="font-medium text-chocolate-dark">
                      Trả hàng trong 3 ngày lịch
                    </p>
                    <p className="mt-0.5">
                      Hỗ trợ yêu cầu trả toàn bộ đơn kể từ ngày nhận hàng.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
