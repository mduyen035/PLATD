import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST() {
  const auth = await requireRole("CUSTOMER");
  if (auth.error) return auth.error;

  const cart = await prisma.cart.findUnique({
    where: { userId: auth.user.id },
    include: {
      items: {
        include: { variant: { include: { product: true } } },
      },
    },
  });

  if (cart) {
    await prisma.$transaction(
      cart.items.map((item) =>
        prisma.cartItem.update({
          where: { id: item.id },
          data: { priceSnapshot: item.variant.product.price },
        })
      )
    );
  }

  return NextResponse.json({ message: "Đã cập nhật giá mới nhất cho giỏ hàng." });
}
