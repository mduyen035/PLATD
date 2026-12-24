"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Eye, Lock, Search, Unlock, X } from "lucide-react";
import { AdminLayout } from "@/components/AdminLayout";
import {
  OrderStatusBadge,
  PaymentStatusBadge,
  SimpleStatusBadge,
} from "@/components/StatusBadge";
import { useToast } from "@/components/ToastContext";
import { formatDateTimeVN, formatVND } from "@/lib/format";

interface CustomerRow {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  address: string | null;
  status: "ACTIVE" | "LOCKED";
  createdAt: string;
  _count: { orders: number };
}

interface CustomerDetail extends CustomerRow {
  orders: {
    id: string;
    orderCode: string;
    totalAmount: number;
    status: string;
    createdAt: string;
    payment: { status: string } | null;
  }[];
}

export default function AdminCustomersPage() {
  const { showToast } = useToast();
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [detail, setDetail] = useState<CustomerDetail | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const qs = new URLSearchParams();
    if (q.trim()) qs.set("q", q.trim());
    if (statusFilter) qs.set("status", statusFilter);
    const res = await fetch(`/api/admin/customers?${qs.toString()}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const d = await res.json();
      setCustomers(d.customers ?? []);
    }
    setLoading(false);
  }, [q, statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleStatus = async (c: CustomerRow) => {
    const nextStatus = c.status === "ACTIVE" ? "LOCKED" : "ACTIVE";
    const msg =
      nextStatus === "LOCKED"
        ? `Xác nhận KHÓA tài khoản "${c.fullName}" (${c.email})? Phiên đăng nhập hiện tại của khách sẽ mất hiệu lực ngay lập tức.`
        : `Xác nhận MỞ KHÓA tài khoản "${c.fullName}" (${c.email})?`;
    if (!window.confirm(msg)) return;

    setBusyId(c.id);
    try {
      const res = await fetch(`/api/admin/customers/${c.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? "Không thể cập nhật trạng thái tài khoản.", "error");
        return;
      }
      showToast(data.message, "success");
      await load();
    } finally {
      setBusyId(null);
    }
  };

  const openDetail = async (id: string) => {
    const res = await fetch(`/api/admin/customers/${id}`, { cache: "no-store" });
    if (res.ok) {
      const d = await res.json();
      setDetail(d.customer);
    }
  };

  return (
    <AdminLayout>
      <h1 className="font-serif text-3xl font-medium text-chocolate-dark">
        Quản lý khách hàng
      </h1>
      <p className="mt-1 text-sm text-chocolate/65">
        Tìm kiếm, xem lịch sử mua hàng, khóa hoặc mở khóa tài khoản khách hàng.
      </p>

      {/* Search & Filter */}
      <div className="card-luxury mt-6 flex flex-col gap-3 p-4 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-chocolate/40" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm theo họ tên, email hoặc số điện thoại..."
            className="input-luxury pl-9"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input-luxury sm:w-48"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="ACTIVE">Hoạt động</option>
          <option value="LOCKED">Bị khóa</option>
        </select>
      </div>

      {/* Table */}
      <div className="card-luxury mt-6 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-ivory-warm/70 text-xs uppercase text-chocolate/70">
              <tr>
                <th className="px-5 py-3">Khách hàng</th>
                <th className="px-5 py-3">Email / SĐT</th>
                <th className="px-5 py-3">Đơn hàng</th>
                <th className="px-5 py-3">Trạng thái</th>
                <th className="px-5 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-chocolate/10">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-chocolate/60">
                    Đang tải...
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-chocolate/60">
                    Không tìm thấy khách hàng phù hợp.
                  </td>
                </tr>
              ) : (
                customers.map((c) => (
                  <tr key={c.id} className="hover:bg-ivory/60">
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-chocolate-dark">{c.fullName}</p>
                      <p className="text-xs text-chocolate/55">
                        Đăng ký: {formatDateTimeVN(c.createdAt)}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-xs">
                      <p>{c.email}</p>
                      <p className="text-chocolate/65">{c.phone}</p>
                    </td>
                    <td className="px-5 py-3.5">{c._count.orders}</td>
                    <td className="px-5 py-3.5">
                      <SimpleStatusBadge status={c.status} type="user" />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openDetail(c.id)}
                          className="btn-secondary px-3 py-1.5 text-xs"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Chi tiết
                        </button>
                        <button
                          type="button"
                          disabled={busyId === c.id}
                          onClick={() => toggleStatus(c)}
                          className={
                            c.status === "ACTIVE"
                              ? "btn-danger px-3 py-1.5 text-xs"
                              : "btn-primary px-3 py-1.5 text-xs"
                          }
                        >
                          {c.status === "ACTIVE" ? (
                            <>
                              <Lock className="h-3.5 w-3.5" />
                              Khóa
                            </>
                          ) : (
                            <>
                              <Unlock className="h-3.5 w-3.5" />
                              Mở khóa
                            </>
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer Detail Modal */}
      {detail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="font-serif text-2xl font-medium text-chocolate-dark">
                  {detail.fullName}
                </h2>
                <p className="text-xs text-chocolate/65">
                  {detail.email} • {detail.phone}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetail(null)}
                className="rounded-lg p-1 text-chocolate/50 hover:bg-ivory-warm"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 rounded-xl bg-ivory-warm/70 p-4 text-sm">
              <p>
                <strong>Địa chỉ mặc định:</strong>{" "}
                {detail.address ?? "Chưa cập nhật"}
              </p>
              <p className="mt-1">
                <strong>Trạng thái:</strong>{" "}
                <SimpleStatusBadge status={detail.status} type="user" />
              </p>
            </div>

            <h3 className="mt-6 font-serif text-lg font-medium text-chocolate-dark">
              Lịch sử mua hàng ({detail.orders.length} đơn)
            </h3>
            {detail.orders.length === 0 ? (
              <p className="mt-2 text-sm text-chocolate/60">Chưa có đơn hàng nào.</p>
            ) : (
              <div className="mt-3 divide-y divide-chocolate/10 rounded-xl border border-chocolate/10">
                {detail.orders.map((o) => (
                  <div
                    key={o.id}
                    className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm"
                  >
                    <div>
                      <Link
                        href={`/orders/${o.id}`}
                        className="font-semibold text-chocolate underline"
                      >
                        {o.orderCode}
                      </Link>
                      <p className="text-xs text-chocolate/55">
                        {formatDateTimeVN(o.createdAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <OrderStatusBadge status={o.status} />
                      {o.payment && <PaymentStatusBadge status={o.payment.status} />}
                      <span className="font-semibold">{formatVND(o.totalAmount)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
