import {
  COUPON_MIN_ORDER_MAX,
  COUPON_MIN_ORDER_MIN,
  COUPON_PERCENT_MAX,
  COUPON_PERCENT_MIN,
  COUPON_USAGE_MAX,
  COUPON_USAGE_MIN,
  PREDEFINED_COLORS,
  PRICE_MAX,
  PRICE_MIN,
  SIZE_MAX,
  SIZE_MIN,
  STOCK_MAX_MANUAL,
  STOCK_MIN,
} from "./constants";

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_REGEX = /^0\d{9}$/;
const NAME_REGEX = /^[\p{L}\s]+$/u;
const COUPON_CODE_REGEX = /^[A-Z0-9]{4,20}$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function isValidCalendarDate(dateStr: string): boolean {
  if (!DATE_REGEX.test(dateStr)) return false;
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function validateFullName(raw: unknown): ValidationResult<string> {
  if (typeof raw !== "string" || raw.trim().length === 0) {
    return { ok: false, error: "Vui lòng nhập họ tên." };
  }
  const value = raw.trim();
  if (value.length < 2 || value.length > 50) {
    return { ok: false, error: "Họ tên phải từ 2 đến 50 ký tự." };
  }
  if (!NAME_REGEX.test(value)) {
    return { ok: false, error: "Họ tên chỉ được chứa chữ cái và khoảng trắng." };
  }
  return { ok: true, value };
}

export function validateEmail(raw: unknown): ValidationResult<string> {
  if (typeof raw !== "string" || raw.trim().length === 0) {
    return { ok: false, error: "Vui lòng nhập email." };
  }
  const value = raw.trim().toLowerCase();
  if (value.length > 100 || !EMAIL_REGEX.test(value)) {
    return { ok: false, error: "Email không hợp lệ." };
  }
  return { ok: true, value };
}

export function validatePhone(raw: unknown): ValidationResult<string> {
  if (typeof raw !== "string" || raw.trim().length === 0) {
    return { ok: false, error: "Vui lòng nhập số điện thoại." };
  }
  const value = raw.trim();
  if (!PHONE_REGEX.test(value)) {
    return {
      ok: false,
      error: "Số điện thoại phải gồm 10 chữ số và bắt đầu bằng 0.",
    };
  }
  return { ok: true, value };
}

export function validatePassword(raw: unknown): ValidationResult<string> {
  if (typeof raw !== "string" || raw.length === 0) {
    return { ok: false, error: "Vui lòng nhập mật khẩu." };
  }
  // Không tự động cắt khoảng trắng của mật khẩu; không được chỉ chứa khoảng trắng
  if (raw.trim().length === 0) {
    return { ok: false, error: "Mật khẩu không được chỉ chứa khoảng trắng." };
  }
  if (raw.length < 8 || raw.length > 64) {
    return { ok: false, error: "Mật khẩu phải từ 8 đến 64 ký tự." };
  }
  return { ok: true, value: raw };
}

export function validateAddress(raw: unknown): ValidationResult<string> {
  if (typeof raw !== "string" || raw.trim().length === 0) {
    return { ok: false, error: "Vui lòng nhập địa chỉ." };
  }
  const value = raw.trim();
  if (value.length < 10 || value.length > 200) {
    return { ok: false, error: "Địa chỉ phải từ 10 đến 200 ký tự." };
  }
  return { ok: true, value };
}

export function validateOrderNote(raw: unknown): ValidationResult<string | null> {
  if (raw === undefined || raw === null || raw === "") {
    return { ok: true, value: null };
  }
  if (typeof raw !== "string") {
    return { ok: false, error: "Ghi chú không hợp lệ." };
  }
  const value = raw.trim();
  if (value.length === 0) return { ok: true, value: null };
  if (value.length > 300) {
    return { ok: false, error: "Ghi chú không được vượt quá 300 ký tự." };
  }
  return { ok: true, value };
}

export function validateCategoryName(raw: unknown): ValidationResult<string> {
  if (typeof raw !== "string" || raw.trim().length === 0) {
    return { ok: false, error: "Vui lòng nhập tên danh mục." };
  }
  const value = raw.trim().replace(/\s+/g, " ");
  if (value.length < 2 || value.length > 50) {
    return { ok: false, error: "Tên danh mục phải từ 2 đến 50 ký tự." };
  }
  return { ok: true, value };
}

export function validateProductName(raw: unknown): ValidationResult<string> {
  if (typeof raw !== "string" || raw.trim().length === 0) {
    return { ok: false, error: "Vui lòng nhập tên sản phẩm." };
  }
  const value = raw.trim().replace(/\s+/g, " ");
  if (value.length < 3 || value.length > 100) {
    return { ok: false, error: "Tên sản phẩm phải từ 3 đến 100 ký tự." };
  }
  return { ok: true, value };
}

export function validateProductDescription(
  raw: unknown
): ValidationResult<string | null> {
  if (raw === undefined || raw === null || raw === "") {
    return { ok: true, value: null };
  }
  if (typeof raw !== "string") {
    return { ok: false, error: "Mô tả sản phẩm không hợp lệ." };
  }
  const value = raw.trim();
  if (value.length > 1000) {
    return { ok: false, error: "Mô tả sản phẩm không được vượt quá 1.000 ký tự." };
  }
  return { ok: true, value: value || null };
}

export function validateStrictInteger(raw: unknown): number | null {
  if (typeof raw === "number") {
    return Number.isInteger(raw) ? raw : null;
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!/^-?\d+$/.test(trimmed)) return null;
    const n = Number(trimmed);
    return Number.isSafeInteger(n) ? n : null;
  }
  return null;
}

export function validatePrice(raw: unknown): ValidationResult<number> {
  const n = validateStrictInteger(raw);
  if (n === null || n < PRICE_MIN || n > PRICE_MAX) {
    return {
      ok: false,
      error: "Giá sản phẩm phải từ 10.000đ đến 5.000.000đ.",
    };
  }
  return { ok: true, value: n };
}

export function validateSize(raw: unknown): ValidationResult<number> {
  const n = validateStrictInteger(raw);
  if (n === null || n < SIZE_MIN || n > SIZE_MAX) {
    return { ok: false, error: "Size phải là số nguyên từ 35 đến 44." };
  }
  return { ok: true, value: n };
}

export function validateManualStock(raw: unknown): ValidationResult<number> {
  const n = validateStrictInteger(raw);
  if (n === null || n < STOCK_MIN || n > STOCK_MAX_MANUAL) {
    return { ok: false, error: "Tồn kho phải là số nguyên từ 0 đến 1.000." };
  }
  return { ok: true, value: n };
}

export function validateColor(raw: unknown): ValidationResult<string> {
  if (typeof raw !== "string" || raw.trim().length === 0) {
    return { ok: false, error: "Vui lòng chọn màu sắc." };
  }
  const value = raw.trim();
  if (!(PREDEFINED_COLORS as readonly string[]).includes(value)) {
    return { ok: false, error: "Màu sắc không nằm trong danh sách cho phép." };
  }
  return { ok: true, value };
}

export function validateQuantity(raw: unknown): ValidationResult<number> {
  const n = validateStrictInteger(raw);
  if (n === null || n <= 0) {
    return { ok: false, error: "Số lượng phải là số nguyên lớn hơn 0." };
  }
  return { ok: true, value: n };
}

export function validateCouponCodeInput(raw: unknown): ValidationResult<string> {
  if (typeof raw !== "string") {
    return { ok: false, error: "Mã giảm giá không hợp lệ." };
  }
  const value = raw.trim().toUpperCase();
  if (!COUPON_CODE_REGEX.test(value)) {
    return { ok: false, error: "Mã giảm giá không hợp lệ." };
  }
  return { ok: true, value };
}

export function validateCouponPayload(body: {
  code?: unknown;
  discountPercent?: unknown;
  minOrderValue?: unknown;
  startDate?: unknown;
  endDate?: unknown;
  maxUsage?: unknown;
  status?: unknown;
}) {
  const codeRes = validateCouponCodeInput(body.code);
  if (!codeRes.ok) {
    return {
      ok: false as const,
      error: "Mã giảm giá phải từ 4 đến 20 ký tự gồm chữ cái A–Z và chữ số 0–9.",
    };
  }

  const percent = validateStrictInteger(body.discountPercent);
  if (percent === null || percent < COUPON_PERCENT_MIN || percent > COUPON_PERCENT_MAX) {
    return { ok: false as const, error: "Tỷ lệ giảm phải là số nguyên từ 1% đến 50%." };
  }

  const minOrder = validateStrictInteger(body.minOrderValue);
  if (minOrder === null || minOrder < COUPON_MIN_ORDER_MIN || minOrder > COUPON_MIN_ORDER_MAX) {
    return {
      ok: false as const,
      error: "Giá trị đơn tối thiểu phải là số nguyên từ 0 đến 100.000.000đ.",
    };
  }

  if (typeof body.startDate !== "string" || !isValidCalendarDate(body.startDate)) {
    return { ok: false as const, error: "Vui lòng chọn ngày bắt đầu hợp lệ." };
  }
  if (typeof body.endDate !== "string" || !isValidCalendarDate(body.endDate)) {
    return { ok: false as const, error: "Vui lòng chọn ngày kết thúc hợp lệ." };
  }
  if (body.endDate < body.startDate) {
    return {
      ok: false as const,
      error: "Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu.",
    };
  }

  const maxUsage = validateStrictInteger(body.maxUsage);
  if (maxUsage === null || maxUsage < COUPON_USAGE_MIN || maxUsage > COUPON_USAGE_MAX) {
    return {
      ok: false as const,
      error: "Tổng lượt sử dụng phải là số nguyên từ 1 đến 1.000.",
    };
  }

  const status = body.status === "DISABLED" ? "DISABLED" : "ACTIVE";

  return {
    ok: true as const,
    value: {
      code: codeRes.value,
      discountPercent: percent,
      minOrderValue: minOrder,
      startDate: body.startDate,
      endDate: body.endDate,
      maxUsage,
      status,
    },
  };
}

export function validateReason(raw: unknown): ValidationResult<string> {
  if (typeof raw !== "string" || raw.trim().length === 0) {
    return { ok: false, error: "Lý do phải từ 5 đến 200 ký tự." };
  }
  const value = raw.trim();
  if (value.length < 5 || value.length > 200) {
    return { ok: false, error: "Lý do phải từ 5 đến 200 ký tự." };
  }
  return { ok: true, value };
}

export function validateImageUrl(raw: unknown): ValidationResult<string> {
  if (typeof raw !== "string" || raw.trim().length === 0) {
    return { ok: false, error: "Vui lòng cung cấp hình ảnh đại diện." };
  }
  const value = raw.trim();
  const isLocal = value.startsWith("/");
  const isHttp = /^https?:\/\/.+/i.test(value);
  if (!isLocal && !isHttp) {
    return { ok: false, error: "Đường dẫn hình ảnh không hợp lệ." };
  }
  return { ok: true, value };
}
