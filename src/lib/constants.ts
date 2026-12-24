export const BRAND_NAME = "PLATD";

export const PREDEFINED_COLORS = [
  "Đen",
  "Kem",
  "Nâu",
  "Nâu Espresso",
  "Trắng Ngà",
  "Champagne",
] as const;

export type PredefinedColor = (typeof PREDEFINED_COLORS)[number];

export const COLOR_SWATCH_MAP: Record<string, string> = {
  "Đen": "#1C1917",
  "Kem": "#E8DCC8",
  "Nâu": "#8B5A2B",
  "Nâu Espresso": "#3B2314",
  "Trắng Ngà": "#F8F4EC",
  "Champagne": "#D8C3A5",
};

export const SIZE_MIN = 35;
export const SIZE_MAX = 44;
export const ALL_SIZES = [35, 36, 37, 38, 39, 40, 41, 42, 43, 44] as const;

export const PRICE_MIN = 10_000;
export const PRICE_MAX = 5_000_000;
export const STOCK_MIN = 0;
export const STOCK_MAX_MANUAL = 1_000;

export const CART_MAX_LINES = 20;

export const COUPON_PERCENT_MIN = 1;
export const COUPON_PERCENT_MAX = 50;
export const COUPON_MIN_ORDER_MIN = 0;
export const COUPON_MIN_ORDER_MAX = 100_000_000;
export const COUPON_USAGE_MIN = 1;
export const COUPON_USAGE_MAX = 1_000;

export const RETURN_WINDOW_DAYS = 3;

export const ORDER_STATUS = {
  PENDING: "PENDING",
  CONFIRMED: "CONFIRMED",
  SHIPPING: "SHIPPING",
  DELIVERED: "DELIVERED",
  CANCELLED: "CANCELLED",
  RETURNED: "RETURNED",
} as const;

export type OrderStatus = (typeof ORDER_STATUS)[keyof typeof ORDER_STATUS];

export const ORDER_STATUS_LABELS: Record<string, string> = {
  PENDING: "Chờ xác nhận",
  CONFIRMED: "Chờ lấy hàng",
  SHIPPING: "Đang giao",
  DELIVERED: "Đã giao",
  CANCELLED: "Đã hủy",
  RETURNED: "Đã trả hàng",
};

export const PAYMENT_STATUS = {
  UNPAID: "UNPAID",
  PAID: "PAID",
  CANCELLED: "CANCELLED",
  REFUNDED: "REFUNDED",
} as const;

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  UNPAID: "Chưa thanh toán",
  PAID: "Đã thanh toán",
  CANCELLED: "Đã hủy",
  REFUNDED: "Đã hoàn tiền",
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  COD: "Thanh toán khi nhận hàng (COD)",
  QR: "Chuyển khoản QR mô phỏng",
};

export const RETURN_STATUS_LABELS: Record<string, string> = {
  PENDING: "Chờ duyệt",
  APPROVED: "Đã duyệt",
  REJECTED: "Từ chối",
};

export const PRODUCT_STATUS_LABELS: Record<string, string> = {
  ACTIVE: "Đang bán",
  DISCONTINUED: "Ngừng bán",
};

export const USER_STATUS_LABELS: Record<string, string> = {
  ACTIVE: "Hoạt động",
  LOCKED: "Bị khóa",
};

export const COUPON_STATUS_LABELS: Record<string, string> = {
  ACTIVE: "Hoạt động",
  DISABLED: "Vô hiệu hóa",
};
