"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Eye, Search, Truck, XCircle } from "lucide-react";
import { AdminLayout } from "@/components/AdminLayout";
import {
  OrderStatusBadge,
  PaymentStatusBadge,
  ReturnStatusBadge,
} from "@/components/StatusBadge";
import { useToast } from "@/components/ToastContext";
import { ORDER_STATUS_LABELS } from "@/lib/constants";
import { formatDateTimeVN, formatVND } from "@/lib/format";

interface AdminOrderRow {
  id: string;
  orderCode: string;
  recipientName: string;
  recipientPhone: string;
  totalAmount: number;
  paymentMethod: string;
  status: string;
  createdAt: string;
  user: { fullName: string; email: string };
  payment: { status: string } | null;
  returnRequest: { status: string; requestCode: string } | null;
}

const STATUS_TABS = [
  "",
  "PENDING",
  "CONFIRMED",
  "SHIPPING",
  "DELIVERED",
  "CANCELLED",
  "RETURNED",
];

export default function AdminOrdersPage() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState<AdminOrderRow[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const qs = new URLSearchParams();
    if (statusFilter) qs.set("status", statusFilter);
    if (q.trim()) qs.set("q", q.trim());

    const res = await fetch(`/api/admin/orders?${qs.toString()}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const d = await res.json();
      setOrders(d.orders ?? []);
    }
    setLoading(false);
  }, [statusFilter, q]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdvanceStatus = async (
    order: AdminOrderRow,
    targetStatus: "CONFIRMED" | "SHIPPING"
  ) => {
    const label =
      targetStatus === "CONFIRMED" ? "Xác nhận đơn hàng" : "Chuyển sang Đang giao";
    if (!window.confirm(`${label} cho đơn ${order.orderCode}?`)) return;

    setBusyId(order.id);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: targetStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? "Không thể cập nhật trạng thái.", "error");
        return;
      }
      showToast(data.message, "success");
      await load();
    } finally {
      setBusyId(null);
    }
  };

  const handleCancelOrder = async (order: AdminOrderRow) => {
    if (
      !window.confirm(
        `Xác nhận HỦY đơn hàng ${order.orderCode}? Hệ thống sẽ hoàn tồn kho và hoàn lượt Coupon (nếu có).`
      )
    ) {
      return;
    }

    setBusyId(order.id);
    try {
      const res = await fetch(`/api/orders/${order.id}/cancel`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? "Không thể hủy đơn hàng.", "error");
        return;
      }
      showToast(data.message, "success");
      await load();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AdminLayout>
      <h1 className="font-serif text-3xl font-medium text-chocolate-dark">
        Quản lý đơn hàng
      </h1>
      <p className="mt-1 text-sm text-chocolate/65">
        Xác nhận đơn, chuyển trạng thái đang giao hoặc hủy đơn hợp lệ. Khách hàng tự
        xác nhận nhận hàng (BR-ORD-06).
      </p>

      {/* Filter Tabs + Search */}
      <div className="mt-6 flex flex-wrap gap-2">
        {STATUS_TABS.map((s) => (
          <button
            key={s || "ALL"}
            type="button"
            onClick={() => setStatusFilter(s)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
              statusFilter === s
                ? "bg-chocolate text-ivory"
                : "border border-chocolate/15 bg-white text-chocolate hover:bg-ivory-warm"
            }`}
          >
            {s ? ORDER_STATUS_LABELS[s] : "Tất cả"}
          </button>
        ))}
      </div>

      <div className="card-luxury mt-4 p-4">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-chocolate/40" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm theo mã đơn, tên người nhận, SĐT hoặc email..."
            className="input-luxury pl-9"
          />
        </div>
      </div>

      {/* Table */}
      <div className="card-luxury mt-6 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-ivory-warm/70 text-xs uppercase text-chocolate/70">
              <tr>
                <th className="px-5 py-3">Mã đơn</th>
                <th className="px-5 py-3">Khách hàng / Người nhận</th>
                <th className="px-5 py-3">Tổng tiền</th>
                <th className="px-5 py-3">Trạng thái</th>
                <th className="px-5 py-3">Thanh toán</th>
                <th className="px-5 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-chocolate/10">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-chocolate/60">
                    Đang tải...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-chocolate/60">
                    Không có đơn hàng nào.
                  </td>
                </tr>
              ) : (
                orders.map((o) => (
                  <tr key={o.id} className="hover:bg-ivory/60">
                    <td className="px-5 py-3.5">
                      <p className="font-mono font-semibold text-chocolate">
                        {o.orderCode}
                      </p>
                      <p className="text-xs text-chocolate/55">
                        {formatDateTimeVN(o.createdAt)}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-xs">
                      <p className="font-medium text-chocolate-dark">
                        {o.recipientName}
                      </p>
                      <p className="text-chocolate/60">
                        {o.recipientPhone} • {o.user.email}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 font-medium text-chocolate">
                      {formatVND(o.totalAmount)}
                      <p className="text-[11px] font-normal text-chocolate/60">
                        {o.paymentMethod === "QR" ? "QR mô phỏng" : "COD"}
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex flex-col items-start gap-1">
                        <OrderStatusBadge status={o.status} />
                        {o.returnRequest && (
                          <ReturnStatusBadge status={o.returnRequest.status} />
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      {o.payment && <PaymentStatusBadge status={o.payment.status} />}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                        <Link
                          href={`/orders/${o.id}`}
                          className="btn-secondary px-2.5 py-1.5 text-xs"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Chi tiết
                        </Link>
                        {o.status === "PENDING" && (
                          <>
                            <button
                              type="button"
                              disabled={busyId === o.id}
                              onClick={() => handleAdvanceStatus(o, "CONFIRMED")}
                              className="btn-primary px-2.5 py-1.5 text-xs"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Xác nhận
                            </button>
                            <button
                              type="button"
                              disabled={busyId === o.id}
                              onClick={() => handleCancelOrder(o)}
                              className="btn-danger px-2.5 py-1.5 text-xs"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Hủy
                            </button>
                          </>
                        )}
                        {o.status === "CONFIRMED" && (
                          <>
                            <button
                              type="button"
                              disabled={busyId === o.id}
                              onClick={() => handleAdvanceStatus(o, "SHIPPING")}
                              className="btn-primary px-2.5 py-1.5 text-xs"
                            >
                              <Truck className="h-3.5 w-3.5" />
                              Chuyển giao
                            </button>
                            <button
                              type="button"
                              disabled={busyId === o.id}
                              onClick={() => handleCancelOrder(o)}
                              className="btn-danger px-2.5 py-1.5 text-xs"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Hủy
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}
