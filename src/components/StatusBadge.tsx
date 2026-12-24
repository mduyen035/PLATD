import React from "react";
import {
  COUPON_STATUS_LABELS,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  PRODUCT_STATUS_LABELS,
  RETURN_STATUS_LABELS,
  USER_STATUS_LABELS,
} from "@/lib/constants";

export function OrderStatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    PENDING: "bg-amber-50 text-amber-800 border-amber-200",
    CONFIRMED: "bg-sky-50 text-sky-800 border-sky-200",
    SHIPPING: "bg-indigo-50 text-indigo-800 border-indigo-200",
    DELIVERED: "bg-emerald-50 text-emerald-800 border-emerald-200",
    CANCELLED: "bg-stone-100 text-stone-700 border-stone-200",
    RETURNED: "bg-rose-50 text-rose-800 border-rose-200",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
        styles[status] ?? "bg-stone-100 text-stone-700 border-stone-200"
      }`}
    >
      {ORDER_STATUS_LABELS[status] ?? status}
    </span>
  );
}

export function PaymentStatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    UNPAID: "bg-amber-50 text-amber-800 border-amber-200",
    PAID: "bg-emerald-50 text-emerald-800 border-emerald-200",
    CANCELLED: "bg-stone-100 text-stone-600 border-stone-200",
    REFUNDED: "bg-purple-50 text-purple-800 border-purple-200",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
        styles[status] ?? "bg-stone-100 text-stone-600 border-stone-200"
      }`}
    >
      {PAYMENT_STATUS_LABELS[status] ?? status}
    </span>
  );
}

export function ReturnStatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    PENDING: "bg-amber-50 text-amber-800 border-amber-200",
    APPROVED: "bg-emerald-50 text-emerald-800 border-emerald-200",
    REJECTED: "bg-red-50 text-red-800 border-red-200",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
        styles[status] ?? "bg-stone-100 text-stone-600 border-stone-200"
      }`}
    >
      {RETURN_STATUS_LABELS[status] ?? status}
    </span>
  );
}

export function SimpleStatusBadge({
  status,
  type,
}: {
  status: string;
  type: "product" | "user" | "coupon";
}) {
  const isPositive = status === "ACTIVE";
  const label =
    type === "product"
      ? PRODUCT_STATUS_LABELS[status]
      : type === "user"
      ? USER_STATUS_LABELS[status]
      : COUPON_STATUS_LABELS[status];
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
        isPositive
          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
          : "border-red-200 bg-red-50 text-red-800"
      }`}
    >
      {label ?? status}
    </span>
  );
}
