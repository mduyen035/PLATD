"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, Eye, RotateCcw } from "lucide-react";
import { AdminLayout } from "@/components/AdminLayout";
import {
  OrderStatusBadge,
  PaymentStatusBadge,
  ReturnStatusBadge,
} from "@/components/StatusBadge";
import { PAYMENT_METHOD_LABELS } from "@/lib/constants";
import { formatDateVN, formatVND } from "@/lib/format";

interface RevenueOrder {
  id: string;
  orderCode: string;
  deliveredDateVN: string | null;
  subtotal: number;
  discountAmount: number;
  totalAmount: number;
  couponCode: string | null;
  paymentMethod: string;
  status: string;
  user: { fullName: string; email: string };
  payment: { status: string } | null;
  returnRequest: { status: string } | null;
}

interface RevenuePayload {
  startDate: string;
  endDate: string;
  isDefaultMonth: boolean;
  totalRevenue: number;
  orderCount: number;
  orders: RevenueOrder[];
}

export default function AdminRevenuePage() {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [data, setData] = useState<RevenuePayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadRevenue = useCallback(async (from?: string, to?: string) => {
    setError(null);
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (from !== undefined && from !== "") qs.set("startDate", from);
      if (to !== undefined && to !== "") qs.set("endDate", to);

      const res = await fetch(`/api/admin/revenue?${qs.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Không thể tải báo cáo doanh thu.");
        return;
      }
      setData(json);
    } catch {
      setError("Không thể kết nối đến máy chủ.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // BR-REV-10: Mặc định hiển thị doanh thu tháng hiện tại
    loadRevenue();
  }, [loadRevenue]);

  const handleFilter = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if ((startDate && !endDate) || (!startDate && endDate)) {
      setError("Vui lòng chọn đầy đủ khoảng thời gian.");
      return;
    }
    if (startDate && endDate && startDate > endDate) {
      setError("Ngày bắt đầu không được lớn hơn ngày kết thúc.");
      return;
    }

    loadRevenue(startDate, endDate);
  };

  const handleResetCurrentMonth = () => {
    setStartDate("");
    setEndDate("");
    loadRevenue();
  };

  return (
    <AdminLayout>
      <h1 className="font-serif text-3xl font-medium text-chocolate-dark">
        Thống kê doanh thu
      </h1>
      <p className="mt-1 text-sm text-chocolate/65">
        Ghi nhận theo ngày khách xác nhận nhận hàng đối với các đơn Đã giao và Đã thanh
        toán (tính theo tổng thanh toán sau giảm giá).
      </p>

      {/* Date Range Filter */}
      <form
        onSubmit={handleFilter}
        className="card-luxury mt-6 flex flex-col gap-4 p-5 sm:flex-row sm:items-end"
      >
        <div className="flex-1">
          <label className="mb-1 block text-xs font-medium text-chocolate-dark">
            Từ ngày
          </label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="input-luxury"
          />
        </div>
        <div className="flex-1">
          <label className="mb-1 block text-xs font-medium text-chocolate-dark">
            Đến ngày
          </label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="input-luxury"
          />
        </div>
        <div className="flex gap-2">
          <button type="submit" className="btn-primary">
            <Calendar className="h-4 w-4" />
            Thống kê
          </button>
          <button
            type="button"
            onClick={handleResetCurrentMonth}
            className="btn-secondary"
          >
            <RotateCcw className="h-4 w-4" />
            Tháng hiện tại
          </button>
        </div>
      </form>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {error}
        </div>
      )}

      {/* Summary KPIs (Exact MOD-06 Scope: Tổng doanh thu + Tổng số đơn đã giao) */}
      {data && (
        <>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="card-luxury p-6">
              <p className="text-xs font-medium uppercase tracking-wider text-chocolate/60">
                Tổng doanh thu ({formatDateVN(data.startDate)} –{" "}
                {formatDateVN(data.endDate)})
              </p>
              <p className="mt-2 font-serif text-3xl font-semibold text-chocolate">
                {formatVND(data.totalRevenue)}
              </p>
              {data.isDefaultMonth && (
                <p className="mt-1 text-xs text-chocolate/55">
                  Đang hiển thị mặc định theo tháng hiện tại (UTC+7)
                </p>
              )}
            </div>

            <div className="card-luxury p-6">
              <p className="text-xs font-medium uppercase tracking-wider text-chocolate/60">
                Tổng số đơn đã giao được tính doanh thu
              </p>
              <p className="mt-2 font-serif text-3xl font-semibold text-chocolate-dark">
                {data.orderCount}
              </p>
              <p className="mt-1 text-xs text-chocolate/55">
                Đơn Đã giao &amp; Đã thanh toán (đơn đã duyệt trả hàng đã được loại trừ)
              </p>
            </div>
          </div>

          {/* Orders List */}
          <div className="card-luxury mt-6 overflow-hidden">
            <div className="border-b border-chocolate/10 px-6 py-4">
              <h2 className="font-serif text-lg font-medium text-chocolate-dark">
                Danh sách đơn hàng tạo doanh thu
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-ivory-warm/70 text-xs uppercase text-chocolate/70">
                  <tr>
                    <th className="px-5 py-3">Mã đơn</th>
                    <th className="px-5 py-3">Khách hàng</th>
                    <th className="px-5 py-3">Ngày nhận hàng</th>
                    <th className="px-5 py-3">Thanh toán</th>
                    <th className="px-5 py-3">Giảm giá</th>
                    <th className="px-5 py-3">Doanh thu ghi nhận</th>
                    <th className="px-5 py-3 text-right">Đối soát</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-chocolate/10">
                  {loading ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-6 py-8 text-center text-chocolate/60"
                      >
                        Đang tải...
                      </td>
                    </tr>
                  ) : data.orders.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-6 py-10 text-center text-chocolate/60"
                      >
                        Không có đơn hàng phù hợp trong khoảng thời gian này.
                      </td>
                    </tr>
                  ) : (
                    data.orders.map((o) => (
                      <tr key={o.id} className="hover:bg-ivory/60">
                        <td className="px-5 py-3.5 font-mono font-semibold text-chocolate">
                          {o.orderCode}
                        </td>
                        <td className="px-5 py-3.5 text-xs">
                          <p className="font-medium text-chocolate-dark">
                            {o.user.fullName}
                          </p>
                          <p className="text-chocolate/55">{o.user.email}</p>
                        </td>
                        <td className="px-5 py-3.5 text-xs">
                          {formatDateVN(o.deliveredDateVN)}
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex flex-col items-start gap-1">
                            <span className="text-xs text-chocolate/70">
                              {PAYMENT_METHOD_LABELS[o.paymentMethod] ?? o.paymentMethod}
                            </span>
                            <div className="flex gap-1">
                              <OrderStatusBadge status={o.status} />
                              {o.payment && (
                                <PaymentStatusBadge status={o.payment.status} />
                              )}
                              {o.returnRequest && (
                                <ReturnStatusBadge status={o.returnRequest.status} />
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-xs text-chocolate/70">
                          {o.discountAmount > 0
                            ? `-${formatVND(o.discountAmount)} (${o.couponCode})`
                            : "0đ"}
                        </td>
                        <td className="px-5 py-3.5 font-semibold text-chocolate">
                          {formatVND(o.totalAmount)}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <Link
                            href={`/orders/${o.id}`}
                            className="btn-secondary px-2.5 py-1.5 text-xs"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Chi tiết
                          </Link>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </AdminLayout>
  );
}
