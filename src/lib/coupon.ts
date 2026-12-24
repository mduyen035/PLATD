import type { Prisma, PrismaClient } from "@prisma/client";
import { calculateDiscount, getVietnamDateString } from "./format";
import { validateCouponCodeInput } from "./validation";

type DbClient = PrismaClient | Prisma.TransactionClient;

export type CouponCheckResult =
  | {
      ok: true;
      promotion: {
        id: string;
        code: string;
        discountPercent: number;
        minOrderValue: number;
        startDate: string;
        endDate: string;
        maxUsage: number;
        usedCount: number;
        status: string;
      };
      discountAmount: number;
      totalAmount: number;
      message: string;
    }
  | {
      ok: false;
      error: string;
      step: number;
    };

/**
 * Thứ tự kiểm tra Coupon chuẩn MOD-04 (9 bước):
 * 1. Mã trống hoặc sai định dạng -> "Mã giảm giá không hợp lệ."
 * 2. Mã không tồn tại -> "Mã giảm giá không tồn tại."
 * 3. Mã bị vô hiệu hóa -> "Mã giảm giá đã bị vô hiệu hóa."
 * 4. Chưa đến ngày áp dụng -> "Mã giảm giá chưa đến thời gian sử dụng."
 * 5. Quá ngày kết thúc -> "Mã giảm giá đã hết hạn."
 * 6. Khách đã sử dụng -> "Bạn đã sử dụng mã giảm giá này."
 * 7. Hết lượt -> "Mã giảm giá đã hết lượt sử dụng."
 * 8. Chưa đủ giá trị đơn -> "Đơn hàng chưa đạt giá trị tối thiểu để sử dụng mã."
 * 9. Hợp lệ -> "Áp dụng mã giảm giá thành công."
 */
export async function validateCouponForUser(params: {
  db: DbClient;
  rawCode: unknown;
  userId: string;
  subtotal: number;
}): Promise<CouponCheckResult> {
  const { db, rawCode, userId, subtotal } = params;

  // Step 1: Format
  const formatRes = validateCouponCodeInput(rawCode);
  if (!formatRes.ok) {
    return { ok: false, error: "Mã giảm giá không hợp lệ.", step: 1 };
  }
  const code = formatRes.value;

  // Step 2: Exists
  const promotion = await db.promotion.findUnique({ where: { code } });
  if (!promotion) {
    return { ok: false, error: "Mã giảm giá không tồn tại.", step: 2 };
  }

  // Step 3: Active status
  if (promotion.status !== "ACTIVE") {
    return { ok: false, error: "Mã giảm giá đã bị vô hiệu hóa.", step: 3 };
  }

  // Step 4 & 5: Date range inclusive (UTC+7 calendar date)
  const todayVN = getVietnamDateString();
  if (todayVN < promotion.startDate) {
    return {
      ok: false,
      error: "Mã giảm giá chưa đến thời gian sử dụng.",
      step: 4,
    };
  }
  if (todayVN > promotion.endDate) {
    return { ok: false, error: "Mã giảm giá đã hết hạn.", step: 5 };
  }

  // Step 6: Customer already used (excluding refunded/cancelled orders)
  const existingUsage = await db.promotionUsage.findFirst({
    where: {
      promotionId: promotion.id,
      userId,
      status: "USED",
    },
  });
  if (existingUsage) {
    return { ok: false, error: "Bạn đã sử dụng mã giảm giá này.", step: 6 };
  }

  // Step 7: Remaining usage
  if (promotion.usedCount >= promotion.maxUsage) {
    return { ok: false, error: "Mã giảm giá đã hết lượt sử dụng.", step: 7 };
  }

  // Step 8: Min order value (checked against subtotal before discount)
  if (subtotal < promotion.minOrderValue) {
    return {
      ok: false,
      error: "Đơn hàng chưa đạt giá trị tối thiểu để sử dụng mã.",
      step: 8,
    };
  }

  // Step 9: Valid
  const discountAmount = calculateDiscount(subtotal, promotion.discountPercent);
  const totalAmount = Math.max(0, subtotal - discountAmount);

  return {
    ok: true,
    promotion,
    discountAmount,
    totalAmount,
    message: "Áp dụng mã giảm giá thành công.",
  };
}
