"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, Package } from "lucide-react";
import { useAuth } from "@/components/AuthContext";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import {
  OrderStatusBadge,
  PaymentStatusBadge,
  ReturnStatusBadge,
} from "@/components/StatusBadge";
import { formatDateTimeVN, formatVND } from "@/lib/format";

interface OrderListItem {
  id: string;
  orderCode: string;
  createdAt: string;
  totalAmount: number;
  status: string;
  paymentMethod: string;
  payment: { status: string } | null;
  returnRequest: { status: string; requestCode: string } | null;
  items: {
    id: string;
    productName: string;
    productImage: string;
    color: string;
    size: number;
    quantity: number;
  }[];
}

export default function OrdersPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [orders, setOrders] = useState<OrderListItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/login?redirect=/orders");
      return;
    }
    if (user.role !== "CUSTOMER") {
      router.replace("/admin/orders");
      return;
    }
    fetch("/api/orders", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setOrders(d.orders ?? []))
      .finally(() => setLoading(false));
  }, [authLoading, user, router]);

  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-serif text-3xl font-medium text-chocolate-dark">
              Đơn hàng của tôi
            </h1>
            <p className="mt-1 text-sm text-chocolate/65">
              Theo dõi trạng thái xử lý, xác nhận nhận hàng hoặc yêu cầu trả hàng
            </p>
          </div>
          <Link href="/returns" className="btn-secondary text-xs">
            Xem yêu cầu trả hàng
          </Link>
        </div>

        {loading ? (
          <div className="mt-8 space-y-4">
            <div className="h-32 animate-pulse rounded-2xl bg-ivory-warm" />
            <div className="h-32 animate-pulse rounded-2xl bg-ivory-warm" />
          </div>
        ) : orders.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-chocolate/10 bg-white px-6 py-16 text-center">
            <Package className="mx-auto h-10 w-10 text-chocolate/30" />
            <p className="mt-4 font-serif text-xl text-chocolate-dark">
              Bạn chưa có đơn hàng nào.
            </p>
            <Link href="/products" className="btn-primary mt-5">
              Mua sắm ngay
            </Link>
          </div>
        ) : (
          <div className="mt-8 space-y-4">
            {orders.map((order) => (
              <Link
                key={order.id}
                href={`/orders/${order.id}`}
                className="card-luxury block p-5 transition-all hover:border-chocolate/30 hover:shadow-md"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-chocolate/10 pb-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-serif text-lg font-semibold text-chocolate-dark">
                      {order.orderCode}
                    </span>
                    <span className="text-xs text-chocolate/55">
                      {formatDateTimeVN(order.createdAt)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <OrderStatusBadge status={order.status} />
                    {order.payment && (
                      <PaymentStatusBadge status={order.payment.status} />
                    )}
                    {order.returnRequest && (
                      <ReturnStatusBadge status={order.returnRequest.status} />
                    )}
                  </div>
                </div>

                <div className="mt-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-3">
                    {order.items[0] && (
                      <img
                        src={order.items[0].productImage}
                        alt={order.items[0].productName}
                        className="h-16 w-16 rounded-lg bg-ivory-warm object-cover"
                      />
                    )}
                    <div className="text-sm">
                      <p className="font-medium text-chocolate-dark">
                        {order.items[0]?.productName}
                        {order.items.length > 1
                          ? ` và ${order.items.length - 1} sản phẩm khác`
                          : ""}
                      </p>
                      <p className="mt-0.5 text-xs text-chocolate/65">
                        Tổng số lượng:{" "}
                        {order.items.reduce((s, i) => s + i.quantity, 0)} đôi •{" "}
                        {order.paymentMethod === "QR" ? "QR mô phỏng" : "COD"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <div className="text-right">
                      <p className="text-xs text-chocolate/60">Tổng thanh toán</p>
                      <p className="text-base font-semibold text-chocolate">
                        {formatVND(order.totalAmount)}
                      </p>
                    </div>
                    <ChevronRight className="h-5 w-5 text-chocolate/40" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
