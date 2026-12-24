import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { getVietnamCurrentMonthRange } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { isValidCalendarDate } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  // BR-REV-01: Chỉ Admin có quyền xem doanh thu
  const auth = await requireRole(
    "ADMIN",
    "Bạn không có quyền truy cập báo cáo doanh thu."
  );
  if (auth.error) return auth.error;

  const sp = request.nextUrl.searchParams;
  const startRaw = sp.get("startDate")?.trim() ?? "";
  const endRaw = sp.get("endDate")?.trim() ?? "";

  let startDate: string;
  let endDate: string;
  let isDefaultMonth = false;

  if (!startRaw && !endRaw) {
    // BR-REV-10: Khi không nhập bộ lọc, mặc định hiển thị doanh thu tháng hiện tại
    const range = getVietnamCurrentMonthRange();
    startDate = range.startDate;
    endDate = range.endDate;
    isDefaultMonth = true;
  } else if (!startRaw || !endRaw) {
    // BR-REV-11: Khi lọc tùy chỉnh, bắt buộc nhập đủ ngày bắt đầu và ngày kết thúc
    return NextResponse.json(
      { error: "Vui lòng chọn đầy đủ khoảng thời gian." },
      { status: 400 }
    );
  } else {
    if (!isValidCalendarDate(startRaw) || !isValidCalendarDate(endRaw)) {
      return NextResponse.json(
        { error: "Khoảng thời gian không hợp lệ." },
        { status: 400 }
      );
    }
    // BR-REV-09: Ngày bắt đầu không được lớn hơn ngày kết thúc
    if (startRaw > endRaw) {
      return NextResponse.json(
        { error: "Ngày bắt đầu không được lớn hơn ngày kết thúc." },
        { status: 400 }
      );
    }
    startDate = startRaw;
    endDate = endRaw;
  }

  // BR-REV-02, BR-REV-03, BR-REV-04, BR-REV-06, BR-REV-07, BR-REV-08:
  // Chỉ tính các đơn có status = DELIVERED, payment.status = PAID, deliveredDateVN nằm trong [startDate, endDate]
  const orders = await prisma.order.findMany({
    where: {
      status: "DELIVERED",
      deliveredDateVN: {
        gte: startDate,
        lte: endDate,
      },
      payment: {
        is: { status: "PAID" },
      },
    },
    orderBy: [{ deliveredAt: "desc" }, { createdAt: "desc" }],
    include: {
      user: { select: { id: true, fullName: true, email: true, phone: true } },
      payment: true,
      returnRequest: true,
      items: true,
    },
  });

  const totalRevenue = orders.reduce((sum, o) => sum + o.totalAmount, 0);

  return NextResponse.json(
    {
      startDate,
      endDate,
      isDefaultMonth,
      totalRevenue,
      orderCount: orders.length,
      orders,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
