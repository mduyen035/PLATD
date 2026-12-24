import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireRole("CUSTOMER");
  if (auth.error) return auth.error;

  const returns = await prisma.returnRequest.findMany({
    where: { userId: auth.user.id },
    orderBy: { requestedAt: "desc" },
    include: {
      order: {
        include: {
          items: true,
          payment: true,
        },
      },
      processedBy: { select: { fullName: true } },
    },
  });

  return NextResponse.json(
    { returns },
    { headers: { "Cache-Control": "no-store" } }
  );
}
