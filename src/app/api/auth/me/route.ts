import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { user: null, cartCount: 0 },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  let cartCount = 0;
  if (user.role === "CUSTOMER") {
    const cart = await prisma.cart.findUnique({
      where: { userId: user.id },
      include: { items: { select: { quantity: true } } },
    });
    if (cart) {
      cartCount = cart.items.reduce((sum, i) => sum + i.quantity, 0);
    }
  }

  return NextResponse.json(
    { user, cartCount },
    { headers: { "Cache-Control": "no-store" } }
  );
}
