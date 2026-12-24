export function formatVND(amount: number): string {
  const rounded = Math.round(amount);
  const formatted = Math.abs(rounded)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${rounded < 0 ? "-" : ""}${formatted}đ`;
}

/**
 * Công thức tính tiền giảm theo đặc tả MOD-04:
 * Tiền giảm = Round(Tạm tính * Tỷ lệ giảm / 100)
 * Làm tròn đến đồng gần nhất, phần lẻ từ 0.5 đồng trở lên làm tròn lên (half-up).
 */
export function calculateDiscount(subtotal: number, discountPercent: number): number {
  if (discountPercent <= 0 || subtotal <= 0) return 0;
  return Math.floor((subtotal * discountPercent) / 100 + 0.5);
}

/**
 * Trả về ngày lịch hiện tại tại Việt Nam (UTC+7) theo định dạng YYYY-MM-DD.
 */
export function getVietnamDateString(date: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(date);
}

/**
 * Trả về khoảng ngày đầu tháng và cuối tháng hiện tại theo giờ Việt Nam (UTC+7).
 */
export function getVietnamCurrentMonthRange(date: Date = new Date()): {
  startDate: string;
  endDate: string;
} {
  const todayVN = getVietnamDateString(date);
  const [yearStr, monthStr] = todayVN.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const startDate = `${yearStr}-${monthStr}-01`;
  const endDate = `${yearStr}-${monthStr}-${String(lastDay).padStart(2, "0")}`;
  return { startDate, endDate };
}

/**
 * Tính số ngày lịch chênh lệch giữa 2 mốc YYYY-MM-DD (UTC+7).
 * Ví dụ: 2027-03-01 đến 2027-03-04 = 3 ngày.
 */
export function diffCalendarDaysVN(fromDateVN: string, toDateVN: string): number {
  const [y1, m1, d1] = fromDateVN.split("-").map(Number);
  const [y2, m2, d2] = toDateVN.split("-").map(Number);
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((t2 - t1) / 86_400_000);
}

export function formatDateTimeVN(date: Date | string | null | undefined): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  const parts = new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(d);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("hour")}:${get("minute")} ${get("day")}/${get("month")}/${get("year")}`;
}

export function formatDateVN(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    const [y, m, d] = dateStr.split("-");
    return `${d}/${m}/${y}`;
  }
  return formatDateTimeVN(dateStr);
}

export function normalizeVietnameseText(input: string): string {
  return input.trim().replace(/\s+/g, " ").toLocaleLowerCase("vi-VN");
}
