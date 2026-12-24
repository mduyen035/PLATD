import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = await requireRole("ADMIN");
  if (auth.error) return auth.error;

  const q = request.nextUrl.searchParams.get("q")?.trim().toLocaleLowerCase("vi-VN") ?? "";
  const status = request.nextUrl.searchParams.get("status") ?? "";

  const customers = await prisma.user.findMany({
    where: {
      role: "CUSTOMER",
      ...(status === "ACTIVE" || status === "LOCKED" ? { status } : {}),
    },
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
      address: true,
      role: true,
      status: true,
      createdAt: true,
      _count: {
        select: { orders: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const filtered = q
    ? customers.filter(
        (c) =>
          c.fullName.toLocaleLowerCase("vi-VN").includes(q) ||
          c.email.toLocaleLowerCase("vi-VN").includes(q) ||
          c.phone.includes(q)
      )
    : customers;

  return NextResponse.json(
    { customers: filtered },
    { headers: { "Cache-Control": "no-store" } }
  );
}
