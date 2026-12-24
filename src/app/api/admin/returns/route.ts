import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = await requireRole("ADMIN");
  if (auth.error) return auth.error;

  const status = request.nextUrl.searchParams.get("status")?.trim() ?? "";

  const returns = await prisma.returnRequest.findMany({
    where: status ? { status } : {},
    orderBy: { requestedAt: "desc" },
    include: {
      user: { select: { id: true, fullName: true, email: true, phone: true } },
      processedBy: { select: { fullName: true } },
      order: {
        include: {
          items: true,
          payment: true,
        },
      },
    },
  });

  return NextResponse.json(
    { returns },
    { headers: { "Cache-Control": "no-store" } }
  );
}
