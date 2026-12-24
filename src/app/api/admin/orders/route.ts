import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = await requireRole("ADMIN");
  if (auth.error) return auth.error;

  const status = request.nextUrl.searchParams.get("status")?.trim() ?? "";
  const q = request.nextUrl.searchParams.get("q")?.trim().toLocaleLowerCase("vi-VN") ?? "";

  const orders = await prisma.order.findMany({
    where: status ? { status } : {},
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { id: true, fullName: true, email: true, phone: true } },
      items: true,
      payment: true,
      returnRequest: true,
    },
  });

  const filtered = q
    ? orders.filter(
        (o) =>
          o.orderCode.toLocaleLowerCase("vi-VN").includes(q) ||
          o.recipientName.toLocaleLowerCase("vi-VN").includes(q) ||
          o.recipientPhone.includes(q) ||
          o.user.email.toLocaleLowerCase("vi-VN").includes(q)
      )
    : orders;

  return NextResponse.json(
    { orders: filtered },
    { headers: { "Cache-Control": "no-store" } }
  );
}
