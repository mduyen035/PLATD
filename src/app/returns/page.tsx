"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { RotateCcw } from "lucide-react";
import { useAuth } from "@/components/AuthContext";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { ReturnStatusBadge } from "@/components/StatusBadge";
import { formatDateTimeVN, formatVND } from "@/lib/format";

interface ReturnItem {
  id: string;
  requestCode: string;
  reason: string;
  status: string;
  rejectReason: string | null;
  requestedAt: string;
  processedAt: string | null;
  order: {
    id: string;
    orderCode: string;
    totalAmount: number;
    deliveredAt: string | null;
    items: { id: string; productName: string; color: string; size: number; quantity: number }[];
  };
}

export default function CustomerReturnsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [returns, setReturns] = useState<ReturnItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/login?redirect=/returns");
      return;
    }
    if (user.role !== "CUSTOMER") {
      router.replace("/admin/returns");
      return;
    }
    fetch("/api/returns", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setReturns(d.returns ?? []))
      .finally(() => setLoading(false));
  }, [authLoading, user, router]);

  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-serif text-3xl font-medium text-chocolate-dark">
              Yêu cầu trả hàng
            </h1>
            <p className="mt-1 text-sm text-chocolate/65">
              Theo dõi kết quả xử lý các yêu cầu trả hàng đã gửi
            </p>
          </div>
          <Link href="/orders" className="btn-secondary text-xs">
            Về danh sách đơn hàng
          </Link>
        </div>

        {loading ? (
          <div className="mt-8 h-40 animate-pulse rounded-2xl bg-ivory-warm" />
        ) : returns.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-chocolate/10 bg-white px-6 py-16 text-center">
            <RotateCcw className="mx-auto h-10 w-10 text-chocolate/30" />
            <p className="mt-4 font-serif text-xl text-chocolate-dark">
              Bạn chưa có yêu cầu trả hàng nào.
            </p>
            <p className="mt-2 text-sm text-chocolate/65">
              Bạn có thể gửi yêu cầu trả toàn bộ đơn tại trang chi tiết đơn hàng Đã giao
              trong vòng 3 ngày lịch kể từ ngày nhận hàng.
            </p>
            <Link href="/orders" className="btn-primary mt-6">
              Xem đơn hàng của tôi
            </Link>
          </div>
        ) : (
          <div className="mt-8 space-y-4">
            {returns.map((r) => (
              <div key={r.id} className="card-luxury p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-chocolate/10 pb-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-serif text-lg font-semibold text-chocolate-dark">
                      {r.requestCode}
                    </span>
                    <span className="text-xs text-chocolate/60">
                      Đơn hàng:{" "}
                      <Link
                        href={`/orders/${r.order.id}`}
                        className="font-medium text-chocolate underline"
                      >
                        {r.order.orderCode}
                      </Link>
                    </span>
                  </div>
                  <ReturnStatusBadge status={r.status} />
                </div>

                <div className="mt-3 space-y-2 text-sm text-chocolate/80">
                  <p>
                    <strong>Ngày gửi yêu cầu:</strong> {formatDateTimeVN(r.requestedAt)}
                  </p>
                  <p>
                    <strong>Số tiền hoàn dự kiến:</strong>{" "}
                    <span className="font-semibold text-chocolate">
                      {formatVND(r.order.totalAmount)}
                    </span>
                  </p>
                  <p>
                    <strong>Lý do của bạn:</strong> {r.reason}
                  </p>
                  {r.status === "REJECTED" && r.rejectReason && (
                    <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-red-800">
                      <strong>Lý do từ chối:</strong> {r.rejectReason}
                    </div>
                  )}
                  {r.status === "APPROVED" && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-emerald-800">
                      Yêu cầu đã được duyệt lúc {formatDateTimeVN(r.processedAt)}. Kho và
                      tiền thanh toán mô phỏng đã được hoàn lại.
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
