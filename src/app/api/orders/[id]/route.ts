import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      user: {
        select: { id: true, fullName: true, email: true, phone: true },
      },
      items: true,
      payment: true,
      statusHistories: {
        orderBy: { createdAt: "asc" },
      },
      returnRequest: {
        include: {
          processedBy: { select: { fullName: true } },
        },
      },
    },
  });

  if (!order) {
    return NextResponse.json(
      { error: "Không tìm thấy đơn hàng." },
      { status: 404 }
    );
  }

  // BR-GEN-04 & BR-ORD-05: Customer không được truy cập đơn hàng của Customer khác
  if (auth.user.role === "CUSTOMER" && order.userId !== auth.user.id) {
    return NextResponse.json(
      { error: "Bạn không có quyền thực hiện thao tác này." },
      { status: 403 }
    );
  }

  return NextResponse.json(
    { order },
    { headers: { "Cache-Control": "no-store" } }
  );
}
