"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, XCircle } from "lucide-react";
import { AdminLayout } from "@/components/AdminLayout";
import { ReturnStatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/components/ToastContext";
import { RETURN_STATUS_LABELS } from "@/lib/constants";
import { formatDateTimeVN, formatDateVN, formatVND } from "@/lib/format";

interface AdminReturnRow {
  id: string;
  requestCode: string;
  reason: string;
  status: string;
  rejectReason: string | null;
  requestedAt: string;
  requestedDateVN: string;
  processedAt: string | null;
  user: { fullName: string; email: string; phone: string };
  order: {
    id: string;
    orderCode: string;
    totalAmount: number;
    deliveredAt: string | null;
    deliveredDateVN: string | null;
    items: {
      id: string;
      productName: string;
      color: string;
      size: number;
      quantity: number;
    }[];
  };
}

export default function AdminReturnsPage() {
  const { showToast } = useToast();
  const [returns, setReturns] = useState<AdminReturnRow[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Reject Modal
  const [rejectTarget, setRejectTarget] = useState<AdminReturnRow | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectError, setRejectError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const qs = statusFilter ? `?status=${statusFilter}` : "";
    const res = await fetch(`/api/admin/returns${qs}`, { cache: "no-store" });
    if (res.ok) {
      const d = await res.json();
      setReturns(d.returns ?? []);
    }
    setLoading(false);
  }, [statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleApprove = async (r: AdminReturnRow) => {
    const confirmed = window.confirm(
      `Duyệt yêu cầu trả hàng ${r.requestCode} (Đơn ${r.order.orderCode})?\nHệ thống sẽ hoàn tồn kho, hoàn tiền mô phỏng ${formatVND(
        r.order.totalAmount
      )}, loại khỏi doanh thu và KHÔNG hoàn lượt Coupon.`
    );
    if (!confirmed) return;

    setBusyId(r.id);
    try {
      const res = await fetch(`/api/admin/returns/${r.id}/process`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "APPROVE" }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? "Không thể duyệt yêu cầu trả hàng.", "error");
        return;
      }
      showToast(data.message, "success");
      await load();
    } finally {
      setBusyId(null);
    }
  };

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    setRejectError(null);

    const trimmed = rejectReason.trim();
    if (trimmed.length < 5 || trimmed.length > 200) {
      setRejectError("Lý do phải từ 5 đến 200 ký tự.");
      return;
    }

    setBusyId(rejectTarget.id);
    try {
      const res = await fetch(`/api/admin/returns/${rejectTarget.id}/process`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "REJECT", rejectReason: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRejectError(data.error ?? "Không thể từ chối yêu cầu.");
        return;
      }
      setRejectTarget(null);
      setRejectReason("");
      showToast(data.message, "success");
      await load();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AdminLayout>
      <h1 className="font-serif text-3xl font-medium text-chocolate-dark">
        Quản lý yêu cầu trả hàng
      </h1>
      <p className="mt-1 text-sm text-chocolate/65">
        Duyệt trả toàn bộ đơn (hoàn kho, hoàn tiền mô phỏng, loại doanh thu, không hoàn
        lượt Coupon) hoặc từ chối kèm lý do (5–200 ký tự).
      </p>

      <div className="mt-6 flex flex-wrap gap-2">
        {["", "PENDING", "APPROVED", "REJECTED"].map((s) => (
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
            {s ? RETURN_STATUS_LABELS[s] : "Tất cả"}
          </button>
        ))}
      </div>

      <div className="mt-6 space-y-4">
        {loading ? (
          <div className="h-36 animate-pulse rounded-2xl bg-ivory-warm" />
        ) : returns.length === 0 ? (
          <div className="card-luxury p-12 text-center text-sm text-chocolate/60">
            Không có yêu cầu trả hàng nào.
          </div>
        ) : (
          returns.map((r) => (
            <div key={r.id} className="card-luxury p-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-chocolate/10 pb-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-base font-semibold text-chocolate">
                      {r.requestCode}
                    </span>
                    <ReturnStatusBadge status={r.status} />
                    <span className="text-xs text-chocolate/60">
                      Đơn hàng:{" "}
                      <Link
                        href={`/orders/${r.order.id}`}
                        className="font-semibold text-chocolate underline"
                      >
                        {r.order.orderCode}
                      </Link>
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-chocolate/65">
                    Khách hàng: <strong>{r.user.fullName}</strong> ({r.user.email} •{" "}
                    {r.user.phone})
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-xs text-chocolate/60">Số tiền cần hoàn</p>
                  <p className="font-serif text-lg font-semibold text-chocolate">
                    {formatVND(r.order.totalAmount)}
                  </p>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-4 text-sm md:grid-cols-2">
                <div className="space-y-1 text-xs text-chocolate/80">
                  <p>
                    <strong>Ngày nhận hàng:</strong>{" "}
                    {formatDateVN(r.order.deliveredDateVN)}
                  </p>
                  <p>
                    <strong>Ngày gửi yêu cầu:</strong> {formatDateTimeVN(r.requestedAt)}
                  </p>
                  <p className="pt-1 text-sm">
                    <strong>Lý do trả hàng:</strong> {r.reason}
                  </p>
                  {r.rejectReason && (
                    <p className="rounded-lg bg-red-50 p-2.5 text-red-800">
                      <strong>Lý do từ chối:</strong> {r.rejectReason}
                    </p>
                  )}
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase text-chocolate/60">
                    Sản phẩm hoàn kho:
                  </p>
                  <ul className="mt-1.5 space-y-1 text-xs text-chocolate/80">
                    {r.order.items.map((item) => (
                      <li key={item.id}>
                        • {item.productName} ({item.color}, size {item.size}) ×{" "}
                        <strong>{item.quantity}</strong>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {r.status === "PENDING" && (
                <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-chocolate/10 pt-4">
                  <button
                    type="button"
                    disabled={busyId === r.id}
                    onClick={() => {
                      setRejectTarget(r);
                      setRejectReason("");
                      setRejectError(null);
                    }}
                    className="btn-danger"
                  >
                    <XCircle className="h-4 w-4" />
                    Từ chối yêu cầu
                  </button>
                  <button
                    type="button"
                    disabled={busyId === r.id}
                    onClick={() => handleApprove(r)}
                    className="btn-primary"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Duyệt trả hàng
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Reject Reason Modal */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h2 className="font-serif text-2xl font-medium text-chocolate-dark">
              Từ chối yêu cầu {rejectTarget.requestCode}
            </h2>
            <p className="mt-1 text-xs text-chocolate/65">
              Đơn hàng {rejectTarget.order.orderCode} sẽ giữ nguyên trạng thái Đã giao và
              doanh thu không thay đổi.
            </p>
            <form onSubmit={handleRejectSubmit} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-chocolate-dark">
                  Lý do từ chối (5–200 ký tự) *
                </label>
                <textarea
                  rows={4}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Nhập lý do từ chối yêu cầu trả hàng..."
                  className="input-luxury"
                />
                {rejectError && (
                  <p role="alert" className="mt-1 text-xs font-medium text-red-700">
                    {rejectError}
                  </p>
                )}
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectTarget(null)}
                  className="btn-secondary"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  disabled={busyId === rejectTarget.id}
                  className="btn-danger"
                >
                  Xác nhận từ chối
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
