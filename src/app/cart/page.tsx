"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, Minus, Plus, ShoppingBag, Trash2, ArrowRight } from "lucide-react";
import { useAuth } from "@/components/AuthContext";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { useToast } from "@/components/ToastContext";
import { formatVND } from "@/lib/format";

interface CartItemRow {
  id: string;
  variantId: string;
  productId: string;
  productCode: string;
  productName: string;
  categoryName: string;
  imageUrl: string;
  color: string;
  size: number;
  sku: string;
  unitPrice: number;
  previousPrice: number;
  priceChanged: boolean;
  quantity: number;
  stock: number;
  isDiscontinued: boolean;
  exceedsStock: boolean;
  outOfStock: boolean;
  lineTotal: number;
}

interface CartPayload {
  items: CartItemRow[];
  subtotal: number;
  totalQuantity: number;
  warnings: string[];
  hasBlockingIssues: boolean;
  hasPriceChanges: boolean;
}

export default function CartPage() {
  const { user, loading: authLoading, setCartCount } = useAuth();
  const { showToast } = useToast();
  const router = useRouter();

  const [cart, setCart] = useState<CartPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [qtyDrafts, setQtyDrafts] = useState<Record<string, string>>({});

  const loadCart = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/cart", { cache: "no-store" });
      if (res.status === 401) {
        router.replace("/login?redirect=/cart");
        return;
      }
      if (!res.ok) {
        const d = await res.json();
        showToast(d.error ?? "Không thể tải giỏ hàng.", "error");
        return;
      }
      const data: CartPayload = await res.json();
      setCart(data);
      setCartCount(data.totalQuantity);
      const drafts: Record<string, string> = {};
      for (const item of data.items) {
        drafts[item.id] = String(item.quantity);
      }
      setQtyDrafts(drafts);
    } catch {
      showToast("Không thể kết nối đến máy chủ.", "error");
    } finally {
      setLoading(false);
    }
  }, [router, setCartCount, showToast]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/login?redirect=/cart");
      return;
    }
    if (user.role !== "CUSTOMER") {
      router.replace("/admin");
      return;
    }
    loadCart();
  }, [authLoading, user, router, loadCart]);

  const updateQuantity = async (itemId: string, rawQty: string | number) => {
    const str = String(rawQty).trim();
    if (!/^\d+$/.test(str) || Number(str) <= 0) {
      showToast("Số lượng phải là số nguyên lớn hơn 0.", "error");
      // Khôi phục lại số lượng đã lưu (BR-CART-19)
      const current = cart?.items.find((i) => i.id === itemId);
      if (current) {
        setQtyDrafts((prev) => ({ ...prev, [itemId]: String(current.quantity) }));
      }
      return;
    }

    setBusyItemId(itemId);
    try {
      const res = await fetch(`/api/cart/items/${itemId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quantity: Number(str) }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? "Không thể cập nhật số lượng.", "error");
        const current = cart?.items.find((i) => i.id === itemId);
        if (current) {
          setQtyDrafts((prev) => ({ ...prev, [itemId]: String(current.quantity) }));
        }
        return;
      }
      await loadCart();
    } catch {
      showToast("Không thể kết nối đến máy chủ.", "error");
    } finally {
      setBusyItemId(null);
    }
  };

  const removeItem = async (itemId: string) => {
    setBusyItemId(itemId);
    try {
      const res = await fetch(`/api/cart/items/${itemId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? "Không thể xóa sản phẩm.", "error");
        return;
      }
      showToast("Đã xóa sản phẩm khỏi giỏ hàng.", "info");
      await loadCart();
    } catch {
      showToast("Không thể kết nối đến máy chủ.", "error");
    } finally {
      setBusyItemId(null);
    }
  };

  const handleProceedCheckout = async () => {
    if (!cart || cart.items.length === 0) {
      showToast("Chưa có sản phẩm nào trong giỏ hàng.", "error");
      return;
    }
    if (cart.hasBlockingIssues) {
      showToast(
        "Vui lòng điều chỉnh số lượng hoặc xóa sản phẩm ngừng bán trước khi đặt hàng.",
        "error"
      );
      return;
    }
    if (cart.hasPriceChanges) {
      await fetch("/api/cart/sync-prices", { method: "POST" });
    }
    router.push("/checkout");
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="font-serif text-3xl font-medium text-chocolate-dark">
          Giỏ hàng của bạn
        </h1>

        {loading || !cart ? (
          <div className="mt-8 space-y-4">
            <div className="h-28 animate-pulse rounded-2xl bg-ivory-warm" />
            <div className="h-28 animate-pulse rounded-2xl bg-ivory-warm" />
          </div>
        ) : cart.items.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-chocolate/10 bg-white px-6 py-16 text-center">
            <ShoppingBag className="mx-auto h-10 w-10 text-chocolate/30" />
            <p className="mt-4 font-serif text-xl text-chocolate-dark">
              Chưa có sản phẩm nào trong giỏ hàng.
            </p>
            <p className="mt-2 text-sm text-chocolate/65">
              Khám phá bộ sưu tập giày da cao cấp PLATD để lựa chọn thiết kế phù hợp.
            </p>
            <Link href="/products" className="btn-primary mt-6">
              Tiếp tục mua sắm
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Cart Items List */}
            <div className="space-y-4 lg:col-span-8">
              {cart.warnings.length > 0 && (
                <div
                  role="alert"
                  className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                    <ul className="list-disc space-y-1 pl-4">
                      {cart.warnings.map((w, idx) => (
                        <li key={idx}>{w}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {cart.items.map((item) => (
                <div
                  key={item.id}
                  className={`card-luxury flex flex-col gap-4 p-4 sm:flex-row sm:items-center ${
                    item.isDiscontinued || item.exceedsStock
                      ? "border-red-200 bg-red-50/30"
                      : ""
                  }`}
                >
                  <Link
                    href={`/products/${item.productId}`}
                    className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-ivory-warm"
                  >
                    <img
                      src={item.imageUrl}
                      alt={item.productName}
                      className="h-full w-full object-cover"
                    />
                  </Link>

                  <div className="flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <Link
                          href={`/products/${item.productId}`}
                          className="font-serif text-lg font-medium text-chocolate-dark hover:text-chocolate"
                        >
                          {item.productName}
                        </Link>
                        <p className="mt-0.5 text-xs text-chocolate/65">
                          Màu: <strong>{item.color}</strong> • Size:{" "}
                          <strong>{item.size}</strong> • Kho: {item.stock}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        disabled={busyItemId === item.id}
                        className="rounded-lg p-1.5 text-chocolate/50 hover:bg-red-50 hover:text-red-700"
                        title="Xóa sản phẩm khỏi giỏ"
                        aria-label={`Xóa ${item.productName}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    {item.isDiscontinued && (
                      <p className="mt-2 text-xs font-medium text-red-700">
                        Sản phẩm không còn được kinh doanh. Vui lòng xóa khỏi giỏ hàng.
                      </p>
                    )}

                    {!item.isDiscontinued && item.exceedsStock && (
                      <p className="mt-2 text-xs font-medium text-red-700">
                        Số lượng vượt quá tồn kho hiện có (Kho: {item.stock}).
                      </p>
                    )}

                    {item.priceChanged && (
                      <p className="mt-1 text-xs font-medium text-amber-700">
                        Đơn giá đã cập nhật từ {formatVND(item.previousPrice)} thành{" "}
                        {formatVND(item.unitPrice)}.
                      </p>
                    )}

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                      <div className="text-sm text-chocolate/75">
                        Đơn giá:{" "}
                        <strong className="text-chocolate-dark">
                          {formatVND(item.unitPrice)}
                        </strong>
                      </div>

                      <div className="flex items-center gap-4">
                        {/* Quantity controls (BR-CART-13: không cho về 0) */}
                        <div className="flex items-center rounded-lg border border-chocolate/20 bg-white">
                          <button
                            type="button"
                            disabled={
                              busyItemId === item.id ||
                              item.isDiscontinued ||
                              item.quantity <= 1
                            }
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            className="px-2.5 py-1.5 text-chocolate hover:bg-ivory-warm disabled:opacity-40"
                            aria-label="Giảm số lượng"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <input
                            type="text"
                            inputMode="numeric"
                            value={qtyDrafts[item.id] ?? String(item.quantity)}
                            disabled={busyItemId === item.id || item.isDiscontinued}
                            onChange={(e) =>
                              setQtyDrafts((prev) => ({
                                ...prev,
                                [item.id]: e.target.value,
                              }))
                            }
                            onBlur={() => {
                              const draft = qtyDrafts[item.id];
                              if (draft !== undefined && draft !== String(item.quantity)) {
                                updateQuantity(item.id, draft);
                              }
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                updateQuantity(item.id, qtyDrafts[item.id] ?? "");
                              }
                            }}
                            className="w-12 border-x border-chocolate/15 py-1 text-center text-sm font-medium text-chocolate-dark focus:outline-none"
                            aria-label="Số lượng sản phẩm"
                          />
                          <button
                            type="button"
                            disabled={busyItemId === item.id || item.isDiscontinued}
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            className="px-2.5 py-1.5 text-chocolate hover:bg-ivory-warm disabled:opacity-40"
                            aria-label="Tăng số lượng"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <p className="min-w-[100px] text-right text-sm font-semibold text-chocolate">
                          {formatVND(item.lineTotal)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              <p className="text-xs text-chocolate/60">
                * Để đổi màu sắc hoặc kích thước, vui lòng xóa dòng hiện tại và chọn lại
                biến thể mới tại trang sản phẩm. Hệ thống thanh toán toàn bộ giỏ hàng.
              </p>
            </div>

            {/* Summary */}
            <div className="lg:col-span-4">
              <div className="card-luxury sticky top-24 p-6">
                <h2 className="font-serif text-xl font-medium text-chocolate-dark">
                  Tóm tắt giỏ hàng
                </h2>

                <div className="mt-5 space-y-3 text-sm">
                  <div className="flex justify-between text-chocolate/75">
                    <span>Số lượng sản phẩm</span>
                    <span className="font-medium text-chocolate-dark">
                      {cart.totalQuantity} đôi ({cart.items.length} loại)
                    </span>
                  </div>
                  <div className="flex justify-between text-chocolate/75">
                    <span>Tạm tính</span>
                    <span className="font-medium text-chocolate-dark">
                      {formatVND(cart.subtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-chocolate/75">
                    <span>Phí vận chuyển</span>
                    <span className="font-medium text-emerald-700">0đ (Miễn phí)</span>
                  </div>
                  <div className="border-t border-chocolate/10 pt-3">
                    <div className="flex justify-between text-base font-semibold text-chocolate-dark">
                      <span>Tổng cộng</span>
                      <span className="text-chocolate">{formatVND(cart.subtotal)}</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleProceedCheckout}
                  disabled={cart.hasBlockingIssues}
                  className="btn-primary mt-6 w-full py-3"
                >
                  Tiến hành đặt hàng
                  <ArrowRight className="h-4 w-4" />
                </button>

                <Link
                  href="/products"
                  className="mt-3 block text-center text-xs text-chocolate/70 underline hover:text-chocolate"
                >
                  Tiếp tục xem sản phẩm
                </Link>
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
