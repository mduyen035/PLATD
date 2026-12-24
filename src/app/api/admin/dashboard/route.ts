import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { getVietnamCurrentMonthRange } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireRole("ADMIN");
  if (auth.error) return auth.error;

  const { startDate, endDate } = getVietnamCurrentMonthRange();

  const [
    totalProducts,
    activeProducts,
    totalCustomers,
    pendingOrders,
    pendingReturns,
    monthOrders,
    recentOrders,
  ] = await Promise.all([
    prisma.product.count(),
    prisma.product.count({ where: { status: "ACTIVE" } }),
    prisma.user.count({ where: { role: "CUSTOMER" } }),
    prisma.order.count({ where: { status: "PENDING" } }),
    prisma.returnRequest.count({ where: { status: "PENDING" } }),
    prisma.order.findMany({
      where: {
        status: "DELIVERED",
        deliveredDateVN: { gte: startDate, lte: endDate },
        payment: { is: { status: "PAID" } },
      },
      select: { totalAmount: true },
    }),
    prisma.order.findMany({
      take: 6,
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { fullName: true } },
        payment: true,
      },
    }),
  ]);

  const currentMonthRevenue = monthOrders.reduce(
    (sum, o) => sum + o.totalAmount,
    0
  );

  return NextResponse.json(
    {
      stats: {
        totalProducts,
        activeProducts,
        totalCustomers,
        pendingOrders,
        pendingReturns,
        currentMonthRevenue,
        currentMonthDeliveredCount: monthOrders.length,
      },
      recentOrders,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
