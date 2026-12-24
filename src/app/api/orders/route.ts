import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { generateNextOrderCode } from "@/lib/codes";
import { validateCouponForUser } from "@/lib/coupon";
import { prisma } from "@/lib/prisma";
import {
  validateAddress,
  validateFullName,
  validateOrderNote,
  validatePhone,
} from "@/lib/validation";

export const dynamic = "force-dynamic";

class OrderCreationError extends Error {
  status: number;
  code: string;
  constructor(message: string, status = 400, code = "ORDER_ERROR") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function GET() {
  const auth = await requireRole("CUSTOMER");
  if (auth.error) return auth.error;

  const orders = await prisma.order.findMany({
    where: { userId: auth.user.id },
    orderBy: { createdAt: "desc" },
    include: {
      items: true,
      payment: true,
      returnRequest: true,
    },
  });

  return NextResponse.json(
    { orders },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: NextRequest) {
  const auth = await requireRole("CUSTOMER");
  if (auth.error) return auth.error;

  try {
    const body = await request.json();

    const nameRes = validateFullName(body.recipientName);
    if (!nameRes.ok) {
      return NextResponse.json(
        { error: nameRes.error, field: "recipientName" },
        { status: 400 }
      );
    }

    const phoneRes = validatePhone(body.recipientPhone);
    if (!phoneRes.ok) {
      return NextResponse.json(
        { error: phoneRes.error, field: "recipientPhone" },
        { status: 400 }
      );
    }

    const addressRes = validateAddress(body.recipientAddress);
    if (!addressRes.ok) {
      return NextResponse.json(
        { error: addressRes.error, field: "recipientAddress" },
        { status: 400 }
      );
    }

    const noteRes = validateOrderNote(body.note);
    if (!noteRes.ok) {
      return NextResponse.json(
        { error: noteRes.error, field: "note" },
        { status: 400 }
      );
    }

    const paymentMethod = body.paymentMethod;
    if (paymentMethod !== "COD" && paymentMethod !== "QR") {
      return NextResponse.json(
        { error: "Phương thức thanh toán không hợp lệ." },
        { status: 400 }
      );
    }

    const rawCouponCode =
      typeof body.couponCode === "string" && body.couponCode.trim() !== ""
        ? body.couponCode.trim()
        : null;

    const idempotencyKey =
      typeof body.idempotencyKey === "string" && body.idempotencyKey.trim() !== ""
        ? `${auth.user.id}:${body.idempotencyKey.trim()}`
        : null;

    const expectedTotalAmount =
      typeof body.expectedTotalAmount === "number"
        ? body.expectedTotalAmount
        : null;

    // BR-CHK-10: Nhấn xác nhận nhiều lần cho cùng một lần đặt hàng chỉ được tạo một đơn
    if (idempotencyKey) {
      const existingOrder = await prisma.order.findUnique({
        where: { idempotencyKey },
        include: { items: true, payment: true },
      });
      if (existingOrder) {
        return NextResponse.json({
          message: "Đặt hàng thành công.",
          order: existingOrder,
          idempotent: true,
        });
      }
    }

    // BR-CHK-08 & BR-CHK-09: Toàn bộ xử lý trong cùng 1 Database Transaction
    const order = await prisma.$transaction(async (tx) => {
      // Kiểm tra lại tài khoản vẫn đang hoạt động
      const freshUser = await tx.user.findUnique({
        where: { id: auth.user.id },
        select: { status: true, fullName: true, role: true },
      });
      if (!freshUser || freshUser.status !== "ACTIVE") {
        throw new OrderCreationError("Tài khoản của bạn đã bị khóa.", 403, "ACCOUNT_LOCKED");
      }

      const cart = await tx.cart.findUnique({
        where: { userId: auth.user.id },
        include: {
          items: {
            orderBy: { createdAt: "asc" },
            include: {
              variant: {
                include: { product: true },
              },
            },
          },
        },
      });

      // BR-CHK-01: Không cho phép đặt hàng khi giỏ trống
      if (!cart || cart.items.length === 0) {
        throw new OrderCreationError(
          "Chưa có sản phẩm nào trong giỏ hàng.",
          400,
          "EMPTY_CART"
        );
      }

      // BR-CHK-02, BR-CHK-03, BR-CHK-04, BR-CHK-12: Kiểm tra lại sản phẩm, giá, tồn kho
      let subtotal = 0;
      for (const item of cart.items) {
        const product = item.variant.product;
        if (product.status !== "ACTIVE") {
          throw new OrderCreationError(
            `Sản phẩm "${product.name}" không còn được kinh doanh. Vui lòng xóa khỏi giỏ hàng.`,
            409,
            "PRODUCT_DISCONTINUED"
          );
        }
        if (item.variant.stock < item.quantity) {
          throw new OrderCreationError(
            `Sản phẩm "${product.name}" (${item.variant.color}, size ${item.variant.size}) vượt quá tồn kho hiện có (Kho: ${item.variant.stock}).`,
            409,
            "INSUFFICIENT_STOCK"
          );
        }
        subtotal += product.price * item.quantity;
      }

      // BR-CP-16 & BR-CHK-15: Kiểm tra lại Coupon tại thời điểm xác nhận cuối cùng; KHÔNG tự động bỏ Coupon
      let discountAmount = 0;
      let promotionId: string | null = null;
      let couponCode: string | null = null;
      let couponPercent: number | null = null;

      if (rawCouponCode) {
        const cpRes = await validateCouponForUser({
          db: tx,
          rawCode: rawCouponCode,
          userId: auth.user.id,
          subtotal,
        });
        if (!cpRes.ok) {
          throw new OrderCreationError(cpRes.error, 409, "COUPON_INVALID");
        }
        discountAmount = cpRes.discountAmount;
        promotionId = cpRes.promotion.id;
        couponCode = cpRes.promotion.code;
        couponPercent = cpRes.promotion.discountPercent;
      }

      // BR-CHK-06: Tính lại tổng tiền tại Backend
      const totalAmount = Math.max(0, subtotal - discountAmount);

      // BR-CHK-05: Nếu giá hoặc số tiền phải thanh toán thay đổi, yêu cầu khách xác nhận lại
      if (expectedTotalAmount !== null && expectedTotalAmount !== totalAmount) {
        throw new OrderCreationError(
          "Giá sản phẩm hoặc tổng tiền thanh toán đã thay đổi. Vui lòng kiểm tra và xác nhận lại.",
          409,
          "PRICE_CHANGED"
        );
      }

      // BR-CP-18: Tranh chấp lượt Coupon cuối cùng (atomic conditional update)
      if (promotionId) {
        const promoBefore = await tx.promotion.findUnique({
          where: { id: promotionId },
        });
        if (!promoBefore) {
          throw new OrderCreationError(
            "Mã giảm giá không tồn tại.",
            409,
            "COUPON_INVALID"
          );
        }
        const promoUpdate = await tx.promotion.updateMany({
          where: {
            id: promotionId,
            status: "ACTIVE",
            usedCount: { lt: promoBefore.maxUsage },
          },
          data: { usedCount: { increment: 1 } },
        });
        if (promoUpdate.count !== 1) {
          throw new OrderCreationError(
            "Mã giảm giá đã hết lượt sử dụng.",
            409,
            "COUPON_EXHAUSTED"
          );
        }
      }

      // BR-CHK-11 & BR-CHK-12: Trừ kho nguyên tử từng biến thể; nếu 1 biến thể thiếu kho -> rollback toàn bộ
      for (const item of cart.items) {
        const stockUpdate = await tx.productVariant.updateMany({
          where: {
            id: item.variantId,
            stock: { gte: item.quantity },
          },
          data: {
            stock: { decrement: item.quantity },
          },
        });
        if (stockUpdate.count !== 1) {
          throw new OrderCreationError(
            `Số lượng sản phẩm "${item.variant.product.name}" (${item.variant.color}, size ${item.variant.size}) không còn đáp ứng yêu cầu.`,
            409,
            "INSUFFICIENT_STOCK"
          );
        }
      }

      const orderCode = await generateNextOrderCode(tx);
      const now = new Date();

      const createdOrder = await tx.order.create({
        data: {
          orderCode,
          userId: auth.user.id,
          idempotencyKey,
          recipientName: nameRes.value,
          recipientPhone: phoneRes.value,
          recipientAddress: addressRes.value,
          note: noteRes.value,
          subtotal,
          discountAmount,
          totalAmount,
          promotionId,
          couponCode,
          couponPercent,
          paymentMethod,
          status: "PENDING", // BR-ORD-01
          // BR-CHK-07: Lưu snapshot đơn giá và biến thể tại thời điểm tạo đơn
          items: {
            create: cart.items.map((item) => ({
              productId: item.variant.product.id,
              variantId: item.variantId,
              productName: item.variant.product.name,
              productImage: item.variant.product.imageUrl,
              color: item.variant.color,
              size: item.variant.size,
              unitPrice: item.variant.product.price,
              quantity: item.quantity,
              lineTotal: item.variant.product.price * item.quantity,
            })),
          },
          payment: {
            create: {
              method: paymentMethod,
              amount: totalAmount,
              status: paymentMethod === "QR" ? "PAID" : "UNPAID",
              paidAt: paymentMethod === "QR" ? now : null,
            },
          },
          statusHistories: {
            create: {
              fromStatus: null,
              toStatus: "PENDING",
              changedById: auth.user.id,
              changedByRole: freshUser.role,
              changedByName: freshUser.fullName,
              note:
                paymentMethod === "QR"
                  ? "Khách hàng đặt hàng và xác nhận chuyển khoản QR mô phỏng."
                  : "Khách hàng đặt hàng thanh toán khi nhận hàng (COD).",
            },
          },
        },
        include: {
          items: true,
          payment: true,
          statusHistories: true,
        },
      });

      // BR-CP-12: Ghi nhận lượt sử dụng Coupon khi tạo đơn thành công
      if (promotionId) {
        await tx.promotionUsage.create({
          data: {
            promotionId,
            userId: auth.user.id,
            orderId: createdOrder.id,
            status: "USED",
          },
        });
      }

      // Xóa toàn bộ sản phẩm đã đặt khỏi giỏ hàng
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });

      return createdOrder;
    });

    return NextResponse.json(
      { message: "Đặt hàng thành công.", order },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof OrderCreationError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status }
      );
    }
    // Race condition on unique idempotencyKey
    if (
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      (err as { code?: string }).code === "P2002"
    ) {
      return NextResponse.json(
        { error: "Yêu cầu đặt hàng đang được xử lý. Vui lòng kiểm tra mục Đơn hàng của tôi." },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "Không thể tạo đơn hàng. Vui lòng thử lại." },
      { status: 500 }
    );
  }
}
