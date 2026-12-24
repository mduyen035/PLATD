import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { generateNextReturnCode } from "@/lib/codes";
import { RETURN_WINDOW_DAYS } from "@/lib/constants";
import { diffCalendarDaysVN, getVietnamDateString } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { validateReason } from "@/lib/validation";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole("CUSTOMER", "Bạn không có quyền thực hiện thao tác này.");
  if (auth.error) return auth.error;

  const { id } = await context.params;

  try {
    const body = await request.json();

    const order = await prisma.order.findUnique({
      where: { id },
      include: { returnRequest: true },
    });

    if (!order) {
      return NextResponse.json(
        { error: "Không tìm thấy đơn hàng." },
        { status: 404 }
      );
    }

    if (order.userId !== auth.user.id) {
      return NextResponse.json(
        { error: "Bạn không có quyền thực hiện thao tác này." },
        { status: 403 }
      );
    }

    // BR-RET-01: Chỉ đơn Đã giao mới được yêu cầu trả hàng
    if (order.status !== "DELIVERED" || !order.deliveredDateVN) {
      return NextResponse.json(
        { error: "Chỉ có thể yêu cầu trả hàng đối với đơn đã giao." },
        { status: 400 }
      );
    }

    // BR-RET-02 & BR-RET-08: Mỗi đơn chỉ được gửi 1 yêu cầu trả hàng trong toàn bộ vòng đời
    if (order.returnRequest) {
      return NextResponse.json(
        { error: "Đơn hàng này đã có yêu cầu trả hàng." },
        { status: 409 }
      );
    }

    // BR-RET-04: Thời hạn 3 ngày theo ngày lịch tại Việt Nam (UTC+7)
    const todayVN = getVietnamDateString();
    const daysElapsed = diffCalendarDaysVN(order.deliveredDateVN, todayVN);
    if (daysElapsed < 0 || daysElapsed > RETURN_WINDOW_DAYS) {
      return NextResponse.json(
        { error: "Đơn hàng đã quá thời hạn trả hàng 3 ngày." },
        { status: 400 }
      );
    }

    // Lý do trả hàng 5-200 ký tự
    const reasonRes = validateReason(body.reason);
    if (!reasonRes.ok) {
      return NextResponse.json({ error: reasonRes.error }, { status: 400 });
    }

    // BR-RET-06: Đơn vẫn giữ trạng thái Đã giao khi yêu cầu chờ duyệt
    const returnRequest = await prisma.$transaction(async (tx) => {
      const requestCode = await generateNextReturnCode(tx);
      return tx.returnRequest.create({
        data: {
          requestCode,
          orderId: order.id,
          userId: auth.user.id,
          reason: reasonRes.value,
          status: "PENDING",
          requestedDateVN: todayVN,
        },
      });
    });

    return NextResponse.json(
      {
        message: "Yêu cầu trả hàng đã được gửi.",
        returnRequest,
      },
      { status: 201 }
    );
  } catch (err) {
    if (
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      (err as { code?: string }).code === "P2002"
    ) {
      return NextResponse.json(
        { error: "Đơn hàng này đã có yêu cầu trả hàng." },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "Không thể gửi yêu cầu trả hàng." },
      { status: 500 }
    );
  }
}
