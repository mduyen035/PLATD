"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { BarChart3, Package, RotateCcw, ShoppingBag, Users } from "lucide-react";
import { AdminLayout } from "@/components/AdminLayout";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/StatusBadge";
import { formatDateTimeVN, formatVND } from "@/lib/format";

interface DashboardData {
  stats: {
    totalProducts: number;
    activeProducts: number;
    totalCustomers: number;
    pendingOrders: number;
    pendingReturns: number;
    currentMonthRevenue: number;
    currentMonthDeliveredCount: number;
  };
  recentOrders: {
    id: string;
    orderCode: string;
    recipientName: string;
    totalAmount: number;
    status: string;
    createdAt: string;
    payment: { status: string } | null;
  }[];
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);

  useEffect(() => {
    fetch("/api/admin/dashboard", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setData(d));
  }, []);

  return (
    <AdminLayout>
      <div>
        <h1 className="font-serif text-3xl font-medium text-chocolate-dark">
          Tổng quan quản trị PLATD
        </h1>
        <p className="mt-1 text-sm text-chocolate/65">
          Theo dõi nhanh hoạt động kinh doanh, đơn hàng và tồn kho
        </p>

        {!data ? (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-28 animate-pulse rounded-xl bg-ivory-warm" />
            ))}
          </div>
        ) : (
          <>
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
              <Link
                href="/admin/revenue"
                className="card-luxury p-5 transition-colors hover:border-chocolate/30"
              >
                <div className="flex items-center justify-between text-chocolate/60">
                  <span className="text-xs font-medium">Doanh thu tháng này</span>
                  <BarChart3 className="h-4 w-4 text-gold" />
                </div>
                <p className="mt-2 font-serif text-2xl font-semibold text-chocolate">
                  {formatVND(data.stats.currentMonthRevenue)}
                </p>
                <p className="mt-1 text-xs text-chocolate/60">
                  {data.stats.currentMonthDeliveredCount} đơn đã giao
                </p>
              </Link>

              <Link
                href="/admin/orders"
                className="card-luxury p-5 transition-colors hover:border-chocolate/30"
              >
                <div className="flex items-center justify-between text-chocolate/60">
                  <span className="text-xs font-medium">Đơn chờ xác nhận</span>
                  <Package className="h-4 w-4 text-amber-600" />
                </div>
                <p className="mt-2 font-serif text-2xl font-semibold text-chocolate-dark">
                  {data.stats.pendingOrders}
                </p>
                <p className="mt-1 text-xs text-chocolate/60">Cần xử lý ngay</p>
              </Link>

              <Link
                href="/admin/returns"
                className="card-luxury p-5 transition-colors hover:border-chocolate/30"
              >
                <div className="flex items-center justify-between text-chocolate/60">
                  <span className="text-xs font-medium">Trả hàng chờ duyệt</span>
                  <RotateCcw className="h-4 w-4 text-rose-600" />
                </div>
                <p className="mt-2 font-serif text-2xl font-semibold text-chocolate-dark">
                  {data.stats.pendingReturns}
                </p>
                <p className="mt-1 text-xs text-chocolate/60">Yêu cầu đang mở</p>
              </Link>

              <Link
                href="/admin/products"
                className="card-luxury p-5 transition-colors hover:border-chocolate/30"
              >
                <div className="flex items-center justify-between text-chocolate/60">
                  <span className="text-xs font-medium">Sản phẩm đang bán</span>
                  <ShoppingBag className="h-4 w-4 text-chocolate" />
                </div>
                <p className="mt-2 font-serif text-2xl font-semibold text-chocolate-dark">
                  {data.stats.activeProducts}/{data.stats.totalProducts}
                </p>
                <p className="mt-1 text-xs text-chocolate/60">Mẫu giày trong kho</p>
              </Link>

              <Link
                href="/admin/customers"
                className="card-luxury p-5 transition-colors hover:border-chocolate/30"
              >
                <div className="flex items-center justify-between text-chocolate/60">
                  <span className="text-xs font-medium">Khách hàng</span>
                  <Users className="h-4 w-4 text-chocolate" />
                </div>
                <p className="mt-2 font-serif text-2xl font-semibold text-chocolate-dark">
                  {data.stats.totalCustomers}
                </p>
                <p className="mt-1 text-xs text-chocolate/60">Tài khoản đăng ký</p>
              </Link>
            </div>

            <div className="card-luxury mt-8 overflow-hidden">
              <div className="flex items-center justify-between border-b border-chocolate/10 px-6 py-4">
                <h2 className="font-serif text-lg font-medium text-chocolate-dark">
                  Đơn hàng gần đây
                </h2>
                <Link
                  href="/admin/orders"
                  className="text-xs font-medium text-chocolate underline"
                >
                  Xem toàn bộ
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-ivory-warm/70 text-xs uppercase text-chocolate/70">
                    <tr>
                      <th className="px-6 py-3">Mã đơn</th>
                      <th className="px-6 py-3">Người nhận</th>
                      <th className="px-6 py-3">Ngày đặt</th>
                      <th className="px-6 py-3">Tổng tiền</th>
                      <th className="px-6 py-3">Trạng thái</th>
                      <th className="px-6 py-3">Thanh toán</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-chocolate/10">
                    {data.recentOrders.map((o) => (
                      <tr key={o.id} className="hover:bg-ivory/70">
                        <td className="px-6 py-3.5 font-medium text-chocolate">
                          <Link href={`/orders/${o.id}`} className="underline">
                            {o.orderCode}
                          </Link>
                        </td>
                        <td className="px-6 py-3.5">{o.recipientName}</td>
                        <td className="px-6 py-3.5 text-xs text-chocolate/65">
                          {formatDateTimeVN(o.createdAt)}
                        </td>
                        <td className="px-6 py-3.5 font-medium">
                          {formatVND(o.totalAmount)}
                        </td>
                        <td className="px-6 py-3.5">
                          <OrderStatusBadge status={o.status} />
                        </td>
                        <td className="px-6 py-3.5">
                          {o.payment && <PaymentStatusBadge status={o.payment.status} />}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  );
}
