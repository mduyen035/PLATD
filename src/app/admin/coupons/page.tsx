"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Power, Trash2, X } from "lucide-react";
import { AdminLayout } from "@/components/AdminLayout";
import { SimpleStatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/components/ToastContext";
import { formatDateVN, formatVND, getVietnamDateString } from "@/lib/format";

interface CouponRow {
  id: string;
  code: string;
  discountPercent: number;
  minOrderValue: number;
  startDate: string;
  endDate: string;
  maxUsage: number;
  usedCount: number;
  remainingUsage: number;
  status: "ACTIVE" | "DISABLED";
  hasTransactions: boolean;
}

const EMPTY_FORM = {
  code: "",
  discountPercent: "10",
  minOrderValue: "500000",
  startDate: getVietnamDateString(),
  endDate: getVietnamDateString(),
  maxUsage: "100",
  status: "ACTIVE" as "ACTIVE" | "DISABLED",
};

export default function AdminCouponsPage() {
  const { showToast } = useToast();
  const [coupons, setCoupons] = useState<CouponRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<CouponRow | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/admin/coupons", { cache: "no-store" });
    if (res.ok) {
      const d = await res.json();
      setCoupons(d.coupons ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditingCoupon(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (c: CouponRow) => {
    setEditingCoupon(c);
    setForm({
      code: c.code,
      discountPercent: String(c.discountPercent),
      minOrderValue: String(c.minOrderValue),
      startDate: c.startDate,
      endDate: c.endDate,
      maxUsage: String(c.maxUsage),
      status: c.status,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setBusy(true);
    try {
      const url = editingCoupon
        ? `/api/admin/coupons/${editingCoupon.id}`
        : "/api/admin/coupons";
      const method = editingCoupon ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error ?? "Không thể lưu mã giảm giá.");
        return;
      }
      setModalOpen(false);
      showToast(data.message, "success");
      await load();
    } finally {
      setBusy(false);
    }
  };

  const handleToggleStatus = async (c: CouponRow) => {
    const nextStatus = c.status === "ACTIVE" ? "DISABLED" : "ACTIVE";
    const res = await fetch(`/api/admin/coupons/${c.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ toggleStatusOnly: true, status: nextStatus }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error ?? "Không thể cập nhật trạng thái.", "error");
      return;
    }
    showToast(data.message, "success");
    await load();
  };

  const handleDelete = async (c: CouponRow) => {
    if (!window.confirm(`Xác nhận xóa mã giảm giá "${c.code}"?`)) return;
    const res = await fetch(`/api/admin/coupons/${c.id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error ?? "Không thể xóa mã giảm giá.", "error");
      return;
    }
    showToast(data.message, "success");
    await load();
  };

  return (
    <AdminLayout>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-medium text-chocolate-dark">
            Quản lý mã giảm giá (Coupon)
          </h1>
          <p className="mt-1 text-sm text-chocolate/65">
            Giảm theo tỷ lệ 1–50% trên tổng đơn hàng. Mã đã phát sinh giao dịch không
            được xóa hoặc sửa nội dung.
          </p>
        </div>
        <button type="button" onClick={openCreate} className="btn-primary">
          <Plus className="h-4 w-4" />
          Tạo mã giảm giá
        </button>
      </div>

      <div className="card-luxury mt-6 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-ivory-warm/70 text-xs uppercase text-chocolate/70">
              <tr>
                <th className="px-5 py-3">Mã Coupon</th>
                <th className="px-5 py-3">Giảm</th>
                <th className="px-5 py-3">Đơn tối thiểu</th>
                <th className="px-5 py-3">Thời gian áp dụng</th>
                <th className="px-5 py-3">Lượt dùng</th>
                <th className="px-5 py-3">Trạng thái</th>
                <th className="px-5 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-chocolate/10">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-chocolate/60">
                    Đang tải...
                  </td>
                </tr>
              ) : (
                coupons.map((c) => (
                  <tr key={c.id} className="hover:bg-ivory/60">
                    <td className="px-5 py-3.5 font-mono font-semibold text-chocolate">
                      {c.code}
                    </td>
                    <td className="px-5 py-3.5 font-medium">{c.discountPercent}%</td>
                    <td className="px-5 py-3.5">{formatVND(c.minOrderValue)}</td>
                    <td className="px-5 py-3.5 text-xs">
                      {formatDateVN(c.startDate)} → {formatDateVN(c.endDate)}
                    </td>
                    <td className="px-5 py-3.5 text-xs">
                      <strong>{c.usedCount}</strong> / {c.maxUsage} (còn{" "}
                      {c.remainingUsage})
                    </td>
                    <td className="px-5 py-3.5">
                      <SimpleStatusBadge status={c.status} type="coupon" />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(c)}
                          className="rounded-lg border border-chocolate/15 p-1.5 text-chocolate hover:bg-ivory-warm"
                          title={
                            c.status === "ACTIVE" ? "Vô hiệu hóa mã" : "Kích hoạt lại mã"
                          }
                        >
                          <Power className="h-4 w-4" />
                        </button>
                        {!c.hasTransactions && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEdit(c)}
                              className="rounded-lg border border-chocolate/15 p-1.5 text-chocolate hover:bg-ivory-warm"
                              title="Chỉnh sửa"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(c)}
                              className="rounded-lg border border-red-200 p-1.5 text-red-700 hover:bg-red-50"
                              title="Xóa mã"
                            >
                              <Trash2 className="h-4 w-4" />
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

      {/* Create/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl font-medium text-chocolate-dark">
                {editingCoupon ? `Sửa mã ${editingCoupon.code}` : "Tạo mã giảm giá mới"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-chocolate/50 hover:bg-ivory-warm"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-chocolate-dark">
                    Mã Coupon (4–20 ký tự A–Z, 0–9) *
                  </label>
                  <input
                    type="text"
                    value={form.code}
                    onChange={(e) =>
                      setForm({ ...form, code: e.target.value.toUpperCase() })
                    }
                    placeholder="VD: LUXURY20"
                    className="input-luxury uppercase"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-chocolate-dark">
                    Tỷ lệ giảm (1–50%) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={form.discountPercent}
                    onChange={(e) =>
                      setForm({ ...form, discountPercent: e.target.value })
                    }
                    className="input-luxury"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-chocolate-dark">
                    Đơn tối thiểu (0–100.000.000đ) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100000000}
                    value={form.minOrderValue}
                    onChange={(e) =>
                      setForm({ ...form, minOrderValue: e.target.value })
                    }
                    className="input-luxury"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-chocolate-dark">
                    Tổng lượt sử dụng (1–1.000) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={1000}
                    value={form.maxUsage}
                    onChange={(e) => setForm({ ...form, maxUsage: e.target.value })}
                    className="input-luxury"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-chocolate-dark">
                    Ngày bắt đầu *
                  </label>
                  <input
                    type="date"
                    value={form.startDate}
                    onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                    className="input-luxury"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-chocolate-dark">
                    Ngày kết thúc *
                  </label>
                  <input
                    type="date"
                    value={form.endDate}
                    onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                    className="input-luxury"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-chocolate-dark">
                    Trạng thái
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        status: e.target.value as "ACTIVE" | "DISABLED",
                      })
                    }
                    className="input-luxury"
                  >
                    <option value="ACTIVE">Hoạt động</option>
                    <option value="DISABLED">Vô hiệu hóa</option>
                  </select>
                </div>
              </div>

              {formError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-800"
                >
                  {formError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn-secondary"
                >
                  Hủy
                </button>
                <button type="submit" disabled={busy} className="btn-primary">
                  {busy ? "Đang lưu..." : "Lưu mã giảm giá"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
