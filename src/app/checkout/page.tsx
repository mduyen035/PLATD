"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  QrCode,
  Tag,
  X,
} from "lucide-react";
import { useAuth } from "@/components/AuthContext";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { useToast } from "@/components/ToastContext";
import { calculateDiscount, formatVND } from "@/lib/format";
import {
  validateAddress,
  validateFullName,
  validateOrderNote,
  validatePhone,
} from "@/lib/validation";

interface CartItemRow {
  id: string;
  productName: string;
  imageUrl: string;
  color: string;
  size: number;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  isDiscontinued: boolean;
  exceedsStock: boolean;
}

interface AppliedCoupon {
  code: string;
  discountPercent: number;
  minOrderValue: number;
}

function makeIdempotencyKey(): string {
  return `chk-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export default function CheckoutPage() {
  const { user, loading: authLoading, setCartCount } = useAuth();
  const { showToast } = useToast();
  const router = useRouter();

  const [items, setItems] = useState<CartItemRow[]>([]);
  const [subtotal, setSubtotal] = useState(0);
  const [hasBlockingIssues, setHasBlockingIssues] = useState(false);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  // Shipping form (auto-filled from profile, editable for this order only)
  const [recipientName, setRecipientName] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [recipientAddress, setRecipientAddress] = useState("");
  const [note, setNote] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"COD" | "QR">("COD");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Coupon state
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(null);
  const [couponMessage, setCouponMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  // Order submission & QR modal
  const [submitting, setSubmitting] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const idempotencyKeyRef = useRef<string>(makeIdempotencyKey());
  const profileFilledRef = useRef(false);

  const loadCart = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/cart", { cache: "no-store" });
      if (res.status === 401) {
        router.replace("/login?redirect=/checkout");
        return;
      }
      const data = await res.json();
      setItems(data.items ?? []);
      setSubtotal(data.subtotal ?? 0);
      setHasBlockingIssues(Boolean(data.hasBlockingIssues));
      setWarnings(data.warnings ?? []);
      setCartCount(data.totalQuantity ?? 0);
    } catch {
      showToast("Không thể tải thông tin giỏ hàng.", "error");
    } finally {
      setLoading(false);
    }
  }, [router, setCartCount, showToast]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/login?redirect=/checkout");
      return;
    }
    if (user.role !== "CUSTOMER") {
      router.replace("/admin");
      return;
    }
    if (!profileFilledRef.current) {
      setRecipientName(user.fullName ?? "");
      setRecipientPhone(user.phone ?? "");
      setRecipientAddress(user.address ?? "");
      profileFilledRef.current = true;
    }
    loadCart();
  }, [authLoading, user, router, loadCart]);

  const discountAmount = appliedCoupon
    ? calculateDiscount(subtotal, appliedCoupon.discountPercent)
    : 0;
  const totalAmount = Math.max(0, subtotal - discountAmount);

  const handleApplyCoupon = async () => {
    setCouponMessage(null);
    setCheckoutError(null);
    setApplyingCoupon(true);
    try {
      const res = await fetch("/api/coupons/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: couponInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAppliedCoupon(null);
        setCouponMessage({
          type: "error",
          text: data.error ?? "Mã giảm giá không hợp lệ.",
        });
        return;
      }
      setAppliedCoupon(data.coupon);
      setCouponInput(data.coupon.code);
      setCouponMessage({
        type: "success",
        text: data.message ?? "Áp dụng mã giảm giá thành công.",
      });
    } catch {
      setCouponMessage({ type: "error", text: "Không thể kiểm tra mã giảm giá." });
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput("");
    setCouponMessage(null);
    setCheckoutError(null);
  };

  const validateShippingForm = (): boolean => {
    const errors: Record<string, string> = {};
    const nameRes = validateFullName(recipientName);
    if (!nameRes.ok) errors.recipientName = nameRes.error;
    const phoneRes = validatePhone(recipientPhone);
    if (!phoneRes.ok) errors.recipientPhone = phoneRes.error;
    const addrRes = validateAddress(recipientAddress);
    if (!addrRes.ok) errors.recipientAddress = addrRes.error;
    const noteRes = validateOrderNote(note);
    if (!noteRes.ok) errors.note = noteRes.error;

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const submitOrder = async (method: "COD" | "QR") => {
    if (submitting) return;
    setCheckoutError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipientName,
          recipientPhone,
          recipientAddress,
          note,
          paymentMethod: method,
          couponCode: appliedCoupon?.code ?? null,
          expectedTotalAmount: totalAmount,
          idempotencyKey: idempotencyKeyRef.current,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setQrModalOpen(false);
        setCheckoutError(data.error ?? "Đặt hàng không thành công.");
        // Nếu giá / kho / coupon thay đổi -> tải lại giỏ và tạo idempotencyKey mới để khách xác nhận lại (BR-CHK-05, BR-CHK-15)
        if (res.status === 409) {
          idempotencyKeyRef.current = makeIdempotencyKey();
          await loadCart();
        }
        return;
      }

      setQrModalOpen(false);
      setCartCount(0);
      showToast(data.message ?? "Đặt hàng thành công.", "success");
      router.push(`/orders/${data.order.id}?placed=1`);
    } catch {
      setQrModalOpen(false);
      setCheckoutError("Không thể kết nối đến máy chủ.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckoutButton = (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError(null);

    if (items.length === 0) {
      setCheckoutError("Chưa có sản phẩm nào trong giỏ hàng.");
      return;
    }
    if (hasBlockingIssues) {
      setCheckoutError(
        "Giỏ hàng có sản phẩm không đủ tồn kho hoặc đã ngừng bán. Vui lòng kiểm tra lại giỏ hàng."
      );
      return;
    }
    if (!validateShippingForm()) return;

    if (paymentMethod === "QR") {
      setQrModalOpen(true);
    } else {
      submitOrder("COD");
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          <h1 className="font-serif text-3xl font-medium text-chocolate-dark">
            Thanh toán &amp; Đặt hàng
          </h1>
          <Link href="/cart" className="text-sm text-chocolate/70 underline hover:text-chocolate">
            Quay lại giỏ hàng
          </Link>
        </div>

        {loading ? (
          <div className="mt-8 h-64 animate-pulse rounded-2xl bg-ivory-warm" />
        ) : items.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-chocolate/10 bg-white px-6 py-16 text-center">
            <p className="font-serif text-xl text-chocolate-dark">
              Chưa có sản phẩm nào trong giỏ hàng.
            </p>
            <Link href="/products" className="btn-primary mt-5">
              Khám phá sản phẩm
            </Link>
          </div>
        ) : (
          <form
            onSubmit={handleCheckoutButton}
            className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12"
            noValidate
          >
            {/* Left: Shipping Info & Payment */}
            <div className="space-y-6 lg:col-span-7">
              {warnings.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <ul className="list-disc space-y-1 pl-4">
                      {warnings.map((w, idx) => (
                        <li key={idx}>{w}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {/* Shipping Info */}
              <div className="card-luxury p-6">
                <h2 className="font-serif text-xl font-medium text-chocolate-dark">
                  1. Thông tin nhận hàng
                </h2>
                <p className="mt-1 text-xs text-chocolate/60">
                  Tự động điền từ hồ sơ của bạn. Thay đổi tại đây chỉ áp dụng cho đơn
                  hàng này và không thay đổi hồ sơ mặc định.
                </p>

                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-chocolate-dark">
                      Họ tên người nhận <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="text"
                      value={recipientName}
                      onChange={(e) => setRecipientName(e.target.value)}
                      className="input-luxury"
                    />
                    {fieldErrors.recipientName && (
                      <p className="mt-1 text-xs text-red-700">
                        {fieldErrors.recipientName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-chocolate-dark">
                      Số điện thoại nhận hàng <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="tel"
                      value={recipientPhone}
                      onChange={(e) => setRecipientPhone(e.target.value)}
                      className="input-luxury"
                    />
                    {fieldErrors.recipientPhone && (
                      <p className="mt-1 text-xs text-red-700">
                        {fieldErrors.recipientPhone}
                      </p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-medium text-chocolate-dark">
                      Địa chỉ giao hàng (10–200 ký tự){" "}
                      <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="text"
                      value={recipientAddress}
                      onChange={(e) => setRecipientAddress(e.target.value)}
                      placeholder="Số nhà, tên đường, phường/xã, quận/huyện, tỉnh/thành phố"
                      className="input-luxury"
                    />
                    {fieldErrors.recipientAddress && (
                      <p className="mt-1 text-xs text-red-700">
                        {fieldErrors.recipientAddress}
                      </p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-medium text-chocolate-dark">
                      Ghi chú đơn hàng (không bắt buộc, tối đa 300 ký tự)
                    </label>
                    <textarea
                      rows={2}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Ghi chú giao hàng (nếu có)..."
                      className="input-luxury"
                    />
                    {fieldErrors.note && (
                      <p className="mt-1 text-xs text-red-700">{fieldErrors.note}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Payment Method */}
              <div className="card-luxury p-6">
                <h2 className="font-serif text-xl font-medium text-chocolate-dark">
                  2. Phương thức thanh toán
                </h2>

                <div className="mt-4 space-y-3">
                  <label
                    className={`flex cursor-pointer items-start gap-3.5 rounded-xl border p-4 transition-colors ${
                      paymentMethod === "COD"
                        ? "border-chocolate bg-ivory-warm/70"
                        : "border-chocolate/15 bg-white hover:border-chocolate/40"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="COD"
                      checked={paymentMethod === "COD"}
                      onChange={() => setPaymentMethod("COD")}
                      className="mt-1 accent-chocolate"
                    />
                    <Banknote className="mt-0.5 h-5 w-5 shrink-0 text-chocolate" />
                    <div>
                      <p className="text-sm font-semibold text-chocolate-dark">
                        Thanh toán khi nhận hàng (COD)
                      </p>
                      <p className="mt-0.5 text-xs text-chocolate/65">
                        Thanh toán tiền mặt khi nhận hàng. Trạng thái thanh toán ban đầu
                        là Chưa thanh toán.
                      </p>
                    </div>
                  </label>

                  <label
                    className={`flex cursor-pointer items-start gap-3.5 rounded-xl border p-4 transition-colors ${
                      paymentMethod === "QR"
                        ? "border-chocolate bg-ivory-warm/70"
                        : "border-chocolate/15 bg-white hover:border-chocolate/40"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="QR"
                      checked={paymentMethod === "QR"}
                      onChange={() => setPaymentMethod("QR")}
                      className="mt-1 accent-chocolate"
                    />
                    <QrCode className="mt-0.5 h-5 w-5 shrink-0 text-chocolate" />
                    <div>
                      <p className="text-sm font-semibold text-chocolate-dark">
                        Chuyển khoản QR mô phỏng
                      </p>
                      <p className="mt-0.5 text-xs text-chocolate/65">
                        Hiển thị mã QR mô phỏng để xác nhận thanh toán ngay (môi trường
                        học tập và kiểm thử).
                      </p>
                    </div>
                  </label>
                </div>
              </div>
            </div>

            {/* Right: Order Items, Coupon, Total */}
            <div className="lg:col-span-5">
              <div className="card-luxury sticky top-24 p-6">
                <h2 className="font-serif text-xl font-medium text-chocolate-dark">
                  Đơn hàng của bạn ({items.length} dòng)
                </h2>

                <div className="mt-4 max-h-64 space-y-3 overflow-y-auto pr-1">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-3 border-b border-chocolate/10 pb-3 last:border-0"
                    >
                      <img
                        src={item.imageUrl}
                        alt={item.productName}
                        className="h-14 w-14 rounded-lg bg-ivory-warm object-cover"
                      />
                      <div className="flex-1 text-xs">
                        <p className="font-serif text-sm font-medium text-chocolate-dark">
                          {item.productName}
                        </p>
                        <p className="text-chocolate/65">
                          {item.color} / Size {item.size} × {item.quantity}
                        </p>
                      </div>
                      <p className="text-sm font-medium text-chocolate">
                        {formatVND(item.lineTotal)}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Coupon Section (MOD-04) */}
                <div className="mt-5 border-t border-chocolate/10 pt-5">
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-chocolate-dark">
                    <Tag className="h-3.5 w-3.5 text-gold" />
                    Mã khuyến mãi (tối đa 1 mã/đơn)
                  </label>

                  {appliedCoupon ? (
                    <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm">
                      <div className="flex items-center gap-2 text-emerald-900">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        <span>
                          <strong>{appliedCoupon.code}</strong> (-
                          {appliedCoupon.discountPercent}%)
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={handleRemoveCoupon}
                        className="inline-flex items-center gap-1 text-xs font-medium text-red-700 hover:underline"
                      >
                        <X className="h-3.5 w-3.5" />
                        Gỡ mã
                      </button>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        placeholder="Nhập mã (VD: WELCOME10, LUXURY20)"
                        className="input-luxury flex-1 uppercase"
                      />
                      <button
                        type="button"
                        onClick={handleApplyCoupon}
                        disabled={applyingCoupon}
                        className="btn-secondary shrink-0 px-4"
                      >
                        {applyingCoupon ? "..." : "Áp dụng"}
                      </button>
                    </div>
                  )}

                  {couponMessage && (
                    <p
                      role="alert"
                      className={`mt-2 text-xs font-medium ${
                        couponMessage.type === "success"
                          ? "text-emerald-700"
                          : "text-red-700"
                      }`}
                    >
                      {couponMessage.text}
                    </p>
                  )}
                </div>

                {/* Totals */}
                <div className="mt-5 space-y-2.5 border-t border-chocolate/10 pt-4 text-sm">
                  <div className="flex justify-between text-chocolate/75">
                    <span>Tạm tính</span>
                    <span>{formatVND(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-chocolate/75">
                    <span>
                      Tiền giảm{" "}
                      {appliedCoupon ? `(${appliedCoupon.discountPercent}%)` : ""}
                    </span>
                    <span className="text-emerald-700">
                      -{formatVND(discountAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between text-chocolate/75">
                    <span>Phí vận chuyển</span>
                    <span className="text-emerald-700">0đ</span>
                  </div>
                  <div className="flex justify-between border-t border-chocolate/10 pt-3 text-base font-semibold text-chocolate-dark">
                    <span>Tổng thanh toán</span>
                    <span className="text-lg text-chocolate">
                      {formatVND(totalAmount)}
                    </span>
                  </div>
                </div>

                {checkoutError && (
                  <div
                    role="alert"
                    className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
                  >
                    {checkoutError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || hasBlockingIssues}
                  className="btn-primary mt-5 w-full py-3"
                >
                  {submitting
                    ? "Đang xử lý đơn hàng..."
                    : paymentMethod === "QR"
                    ? "Tiếp tục thanh toán QR mô phỏng"
                    : "Xác nhận đặt hàng"}
                </button>
              </div>
            </div>
          </form>
        )}
      </main>

      {/* Simulated QR Payment Modal (MOD-04 4.6) */}
      {qrModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="text-center">
              <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
                MÔI TRƯỜNG MÔ PHỎNG — KHÔNG CHUYỂN TIỀN THẬT
              </span>
              <h2 className="mt-3 font-serif text-2xl font-medium text-chocolate-dark">
                Thanh toán QR mô phỏng
              </h2>
              <p className="mt-1 text-xs text-chocolate/65">
                Đây là giao diện mô phỏng phục vụ học tập và kiểm thử.
              </p>

              {/* Simulated QR SVG */}
              <div className="mx-auto mt-5 flex h-52 w-52 items-center justify-center rounded-2xl border-2 border-chocolate/15 bg-ivory p-4">
                <svg
                  viewBox="0 0 120 120"
                  className="h-full w-full text-chocolate-dark"
                  aria-label="Mã QR thanh toán mô phỏng PLATD"
                >
                  <rect width="120" height="120" fill="#FAF8F5" />
                  {/* Corner finders */}
                  <rect x="8" y="8" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="6" />
                  <rect x="16" y="16" width="12" height="12" fill="currentColor" />
                  <rect x="84" y="8" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="6" />
                  <rect x="92" y="16" width="12" height="12" fill="currentColor" />
                  <rect x="8" y="84" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="6" />
                  <rect x="16" y="92" width="12" height="12" fill="currentColor" />
                  {/* Pattern dots */}
                  <rect x="46" y="10" width="8" height="8" fill="currentColor" />
                  <rect x="60" y="10" width="14" height="8" fill="currentColor" />
                  <rect x="46" y="26" width="14" height="8" fill="currentColor" />
                  <rect x="68" y="26" width="8" height="8" fill="currentColor" />
                  <rect x="10" y="46" width="14" height="8" fill="currentColor" />
                  <rect x="30" y="46" width="8" height="14" fill="currentColor" />
                  <rect x="46" y="46" width="28" height="28" rx="4" fill="#3B2314" />
                  <text
                    x="60"
                    y="64"
                    textAnchor="middle"
                    fill="#FAF8F5"
                    fontSize="11"
                    fontWeight="bold"
                  >
                    DP
                  </text>
                  <rect x="84" y="46" width="10" height="14" fill="currentColor" />
                  <rect x="102" y="46" width="10" height="8" fill="currentColor" />
                  <rect x="10" y="64" width="10" height="10" fill="currentColor" />
                  <rect x="84" y="68" width="16" height="8" fill="currentColor" />
                  <rect x="46" y="84" width="10" height="12" fill="currentColor" />
                  <rect x="64" y="84" width="12" height="8" fill="currentColor" />
                  <rect x="84" y="84" width="28" height="8" fill="currentColor" />
                  <rect x="46" y="102" width="22" height="10" fill="currentColor" />
                  <rect x="76" y="100" width="12" height="12" fill="currentColor" />
                  <rect x="96" y="100" width="16" height="12" fill="currentColor" />
                </svg>
              </div>

              <div className="mt-4 rounded-xl bg-ivory-warm px-4 py-3">
                <p className="text-xs text-chocolate/70">Tổng thanh toán</p>
                <p className="mt-0.5 font-serif text-2xl font-semibold text-chocolate">
                  {formatVND(totalAmount)}
                </p>
                <p className="mt-1 text-xs text-chocolate/60">
                  Nội dung: PLATD — {recipientPhone}
                </p>
              </div>

              <div className="mt-6 flex flex-col gap-2.5">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => submitOrder("QR")}
                  className="btn-primary w-full py-3"
                >
                  {submitting ? "Đang xác nhận..." : "Xác nhận đã chuyển khoản"}
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    // BR-CHK-13: Hủy QR -> không tạo đơn, không trừ kho, không trừ Coupon, giữ nguyên giỏ hàng
                    setQrModalOpen(false);
                    showToast(
                      "Đã hủy thanh toán QR. Giỏ hàng và mã giảm giá của bạn vẫn được giữ nguyên.",
                      "info"
                    );
                  }}
                  className="btn-secondary w-full py-2.5"
                >
                  Hủy thanh toán
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
