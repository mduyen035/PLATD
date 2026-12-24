"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, Clock, RotateCcw, XCircle } from "lucide-react";
import { useAuth } from "@/components/AuthContext";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import {
  OrderStatusBadge,
  PaymentStatusBadge,
  ReturnStatusBadge,
} from "@/components/StatusBadge";
import { useToast } from "@/components/ToastContext";
import {
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
} from "@/lib/constants";
import { formatDateTimeVN, formatDateVN, formatVND } from "@/lib/format";

interface OrderDetail {
  id: string;
  orderCode: string;
  recipientName: string;
  recipientPhone: string;
  recipientAddress: string;
  note: string | null;
  subtotal: number;
  discountAmount: number;
  totalAmount: number;
  couponCode: string | null;
  couponPercent: number | null;
  paymentMethod: string;
  status: string;
  deliveredAt: string | null;
  deliveredDateVN: string | null;
  createdAt: string;
  items: {
    id: string;
    productName: string;
    productImage: string;
    color: string;
    size: number;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
  }[];
  payment: {
    status: string;
    method: string;
    amount: number;
    paidAt: string | null;
    refundedAt: string | null;
  } | null;
  statusHistories: {
    id: string;
    fromStatus: string | null;
    toStatus: string;
    changedByName: string;
    changedByRole: string;
    note: string | null;
    createdAt: string;
  }[];
  returnRequest: {
    id: string;
    requestCode: string;
    reason: string;
    status: string;
    rejectReason: string | null;
    requestedAt: string;
    requestedDateVN: string;
    processedAt: string | null;
  } | null;
}

function OrderDetailContent() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { showToast } = useToast();

  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState(false);

  // Return request form state
  const [returnModalOpen, setReturnModalOpen] = useState(false);
  const [returnReason, setReturnReason] = useState("");
  const [returnError, setReturnError] = useState<string | null>(null);

  const justPlaced = searchParams.get("placed") === "1";

  const loadOrder = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/orders/${params.id}`, { cache: "no-store" });
      if (res.status === 401) {
        router.replace(`/login?redirect=/orders/${params.id}`);
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Không thể tải chi tiết đơn hàng.");
        setOrder(null);
      } else {
        setOrder(data.order);
      }
    } catch {
      setError("Không thể kết nối đến máy chủ.");
    } finally {
      setLoading(false);
    }
  }, [params.id, router]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace(`/login?redirect=/orders/${params.id}`);
      return;
    }
    loadOrder();
  }, [authLoading, user, router, params.id, loadOrder]);

  const handleCancelOrder = async () => {
    if (!order) return;
    const confirmed = window.confirm(
      `Bạn có chắc chắn muốn hủy đơn hàng ${order.orderCode}? Tồn kho và mã giảm giá (nếu có) sẽ được hoàn lại.`
    );
    if (!confirmed) return;

    setActionBusy(true);
    try {
      const res = await fetch(`/api/orders/${order.id}/cancel`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? "Không thể hủy đơn hàng.", "error");
        return;
      }
      showToast(data.message ?? "Hủy đơn hàng thành công.", "success");
      await loadOrder();
    } catch {
      showToast("Không thể kết nối đến máy chủ.", "error");
    } finally {
      setActionBusy(false);
    }
  };

  const handleConfirmDelivery = async () => {
    if (!order) return;
    const confirmed = window.confirm(
      `Xác nhận bạn đã nhận đầy đủ sản phẩm của đơn hàng ${order.orderCode}?`
    );
    if (!confirmed) return;

    setActionBusy(true);
    try {
      const res = await fetch(`/api/orders/${order.id}/confirm-delivery`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? "Không thể xác nhận nhận hàng.", "error");
        return;
      }
      showToast(data.message ?? "Xác nhận nhận hàng thành công.", "success");
      await loadOrder();
    } catch {
      showToast("Không thể kết nối đến máy chủ.", "error");
    } finally {
      setActionBusy(false);
    }
  };

  const handleSubmitReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;
    setReturnError(null);

    const trimmed = returnReason.trim();
    if (trimmed.length < 5 || trimmed.length > 200) {
      setReturnError("Lý do phải từ 5 đến 200 ký tự.");
      return;
    }

    setActionBusy(true);
    try {
      const res = await fetch(`/api/orders/${order.id}/return`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReturnError(data.error ?? "Không thể gửi yêu cầu trả hàng.");
        return;
      }
      setReturnModalOpen(false);
      setReturnReason("");
      showToast(data.message ?? "Yêu cầu trả hàng đã được gửi.", "success");
      await loadOrder();
    } catch {
      setReturnError("Không thể kết nối đến máy chủ.");
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href={user?.role === "ADMIN" ? "/admin/orders" : "/orders"}
        className="inline-flex items-center gap-1.5 text-sm text-chocolate/70 hover:text-chocolate"
      >
        <ArrowLeft className="h-4 w-4" />
        Quay lại danh sách đơn hàng
      </Link>

      {justPlaced && (
        <div className="mt-5 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm text-emerald-900">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          <div>
            <p className="font-semibold">Đặt hàng thành công!</p>
            <p className="text-xs text-emerald-800">
              Cảm ơn bạn đã mua sắm tại PLATD. Đơn hàng của bạn đang ở trạng thái Chờ
              xác nhận.
            </p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="mt-8 h-72 animate-pulse rounded-2xl bg-ivory-warm" />
      ) : error || !order ? (
        <div className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-800">
          {error ?? "Không tìm thấy đơn hàng."}
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          {/* Header Card */}
          <div className="card-luxury p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.15em] text-gold">
                  Chi tiết đơn hàng
                </p>
                <h1 className="mt-1 font-serif text-3xl font-medium text-chocolate-dark">
                  {order.orderCode}
                </h1>
                <p className="mt-1 text-xs text-chocolate/60">
                  Ngày đặt: {formatDateTimeVN(order.createdAt)}
                  {order.deliveredAt &&
                    ` • Ngày nhận: ${formatDateTimeVN(order.deliveredAt)}`}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <OrderStatusBadge status={order.status} />
                {order.payment && <PaymentStatusBadge status={order.payment.status} />}
              </div>
            </div>

            {/* Customer Actions */}
            {user?.role === "CUSTOMER" && (
              <div className="mt-5 flex flex-wrap gap-3 border-t border-chocolate/10 pt-5">
                {(order.status === "PENDING" || order.status === "CONFIRMED") && (
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={handleCancelOrder}
                    className="btn-danger"
                  >
                    <XCircle className="h-4 w-4" />
                    Hủy đơn hàng
                  </button>
                )}

                {order.status === "SHIPPING" && (
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={handleConfirmDelivery}
                    className="btn-primary"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Đã nhận được hàng
                  </button>
                )}

                {order.status === "DELIVERED" && !order.returnRequest && (
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => {
                      setReturnError(null);
                      setReturnModalOpen(true);
                    }}
                    className="btn-secondary"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Yêu cầu trả hàng (toàn bộ đơn)
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Return Request Info (if exists) */}
          {order.returnRequest && (
            <div className="card-luxury border-amber-200/80 p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-serif text-lg font-medium text-chocolate-dark">
                  Yêu cầu trả hàng ({order.returnRequest.requestCode})
                </h2>
                <ReturnStatusBadge status={order.returnRequest.status} />
              </div>
              <div className="mt-3 space-y-1.5 text-sm text-chocolate/80">
                <p>
                  <strong>Ngày gửi yêu cầu:</strong>{" "}
                  {formatDateTimeVN(order.returnRequest.requestedAt)} (Ngày lịch:{" "}
                  {formatDateVN(order.returnRequest.requestedDateVN)})
                </p>
                <p>
                  <strong>Lý do trả hàng:</strong> {order.returnRequest.reason}
                </p>
                {order.returnRequest.status === "REJECTED" &&
                  order.returnRequest.rejectReason && (
                    <p className="rounded-lg bg-red-50 p-3 text-red-800">
                      <strong>Lý do từ chối của cửa hàng:</strong>{" "}
                      {order.returnRequest.rejectReason}
                    </p>
                  )}
                {order.returnRequest.status === "APPROVED" && (
                  <p className="rounded-lg bg-emerald-50 p-3 text-emerald-800">
                    Yêu cầu trả hàng đã được duyệt. Tiền thanh toán (
                    {formatVND(order.totalAmount)}) đã được hoàn tiền mô phỏng.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Recipient & Payment Details */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="card-luxury p-6">
              <h2 className="font-serif text-lg font-medium text-chocolate-dark">
                Thông tin người nhận
              </h2>
              <div className="mt-3 space-y-1.5 text-sm text-chocolate/80">
                <p>
                  <strong>Họ tên:</strong> {order.recipientName}
                </p>
                <p>
                  <strong>Số điện thoại:</strong> {order.recipientPhone}
                </p>
                <p>
                  <strong>Địa chỉ:</strong> {order.recipientAddress}
                </p>
                {order.note && (
                  <p>
                    <strong>Ghi chú:</strong> {order.note}
                  </p>
                )}
              </div>
            </div>

            <div className="card-luxury p-6">
              <h2 className="font-serif text-lg font-medium text-chocolate-dark">
                Thanh toán
              </h2>
              <div className="mt-3 space-y-1.5 text-sm text-chocolate/80">
                <p>
                  <strong>Phương thức:</strong>{" "}
                  {PAYMENT_METHOD_LABELS[order.paymentMethod] ?? order.paymentMethod}
                </p>
                <p>
                  <strong>Trạng thái:</strong>{" "}
                  {order.payment && <PaymentStatusBadge status={order.payment.status} />}
                </p>
                {order.payment?.paidAt && (
                  <p>
                    <strong>Thời điểm thanh toán:</strong>{" "}
                    {formatDateTimeVN(order.payment.paidAt)}
                  </p>
                )}
                {order.payment?.refundedAt && (
                  <p>
                    <strong>Thời điểm hoàn tiền mô phỏng:</strong>{" "}
                    {formatDateTimeVN(order.payment.refundedAt)}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Items & Price Summary */}
          <div className="card-luxury p-6">
            <h2 className="font-serif text-lg font-medium text-chocolate-dark">
              Sản phẩm trong đơn hàng
            </h2>

            <div className="mt-4 divide-y divide-chocolate/10">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-4 py-3.5"
                >
                  <div className="flex items-center gap-3.5">
                    <img
                      src={item.productImage}
                      alt={item.productName}
                      className="h-16 w-16 rounded-lg bg-ivory-warm object-cover"
                    />
                    <div>
                      <p className="font-serif text-base font-medium text-chocolate-dark">
                        {item.productName}
                      </p>
                      <p className="text-xs text-chocolate/65">
                        Màu: {item.color} • Size: {item.size} • Đơn giá:{" "}
                        {formatVND(item.unitPrice)} × {item.quantity}
                      </p>
                    </div>
                  </div>
                  <p className="text-sm font-semibold text-chocolate">
                    {formatVND(item.lineTotal)}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-4 space-y-2 border-t border-chocolate/10 pt-4 text-sm">
              <div className="flex justify-between text-chocolate/75">
                <span>Tạm tính</span>
                <span>{formatVND(order.subtotal)}</span>
              </div>
              <div className="flex justify-between text-chocolate/75">
                <span>
                  Giảm giá{" "}
                  {order.couponCode
                    ? `(${order.couponCode} - ${order.couponPercent}%)`
                    : ""}
                </span>
                <span className="text-emerald-700">
                  -{formatVND(order.discountAmount)}
                </span>
              </div>
              <div className="flex justify-between text-chocolate/75">
                <span>Phí vận chuyển</span>
                <span>0đ</span>
              </div>
              <div className="flex justify-between border-t border-chocolate/10 pt-2 text-base font-semibold text-chocolate-dark">
                <span>Tổng thanh toán</span>
                <span className="text-chocolate">{formatVND(order.totalAmount)}</span>
              </div>
            </div>
          </div>

          {/* Status History (BR-ORD-10 & NFR-11) */}
          <div className="card-luxury p-6">
            <h2 className="flex items-center gap-2 font-serif text-lg font-medium text-chocolate-dark">
              <Clock className="h-4 w-4 text-gold" />
              Lịch sử trạng thái đơn hàng
            </h2>
            <ol className="mt-4 space-y-3 border-l-2 border-champagne pl-4">
              {order.statusHistories.map((h) => (
                <li key={h.id} className="text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-chocolate-dark">
                      {h.fromStatus
                        ? `${ORDER_STATUS_LABELS[h.fromStatus] ?? h.fromStatus} → `
                        : ""}
                      {ORDER_STATUS_LABELS[h.toStatus] ?? h.toStatus}
                    </span>
                    <span className="text-xs text-chocolate/55">
                      • {formatDateTimeVN(h.createdAt)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-chocolate/70">
                    Người thực hiện: {h.changedByName} (
                    {h.changedByRole === "ADMIN" ? "Quản trị viên" : "Khách hàng"})
                    {h.note ? ` — ${h.note}` : ""}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}

      {/* Return Request Modal */}
      {returnModalOpen && order && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h2 className="font-serif text-2xl font-medium text-chocolate-dark">
              Yêu cầu trả hàng
            </h2>
            <p className="mt-1 text-xs text-chocolate/65">
              Áp dụng trả toàn bộ đơn hàng {order.orderCode} trong vòng 3 ngày lịch kể từ
              ngày nhận hàng.
            </p>

            <form onSubmit={handleSubmitReturn} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-chocolate-dark">
                  Lý do trả hàng (5–200 ký tự) <span className="text-red-600">*</span>
                </label>
                <textarea
                  rows={4}
                  value={returnReason}
                  onChange={(e) => setReturnReason(e.target.value)}
                  placeholder="Vui lòng mô tả lý do bạn muốn trả đơn hàng..."
                  className="input-luxury"
                />
                {returnError && (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-red-700">
                    {returnError}
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReturnModalOpen(false)}
                  className="btn-secondary"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  disabled={actionBusy}
                  className="btn-primary"
                >
                  {actionBusy ? "Đang gửi..." : "Gửi yêu cầu trả hàng"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}

export default function OrderDetailPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <Suspense fallback={<div className="flex-1" />}>
        <OrderDetailContent />
      </Suspense>
      <Footer />
    </div>
  );
}
