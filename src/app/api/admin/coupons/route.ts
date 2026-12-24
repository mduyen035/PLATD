import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { validateCouponPayload } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireRole("ADMIN");
  if (auth.error) return auth.error;

  const coupons = await prisma.promotion.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { usages: true } },
    },
  });

  return NextResponse.json(
    {
      coupons: coupons.map((c) => ({
        ...c,
        hasTransactions: c._count.usages > 0,
        remainingUsage: Math.max(0, c.maxUsage - c.usedCount),
      })),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: NextRequest) {
  const auth = await requireRole("ADMIN");
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const res = validateCouponPayload(body);
    if (!res.ok) {
      return NextResponse.json({ error: res.error }, { status: 400 });
    }

    // BR-CP-01: Mã giảm giá là duy nhất
    const exists = await prisma.promotion.findUnique({
      where: { code: res.value.code },
    });
    if (exists) {
      return NextResponse.json(
        { error: "Mã giảm giá đã tồn tại." },
        { status: 409 }
      );
    }

    const coupon = await prisma.promotion.create({
      data: res.value,
    });

    return NextResponse.json(
      { message: "Tạo mã giảm giá thành công.", coupon },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Không thể tạo mã giảm giá." },
      { status: 500 }
    );
  }
}
