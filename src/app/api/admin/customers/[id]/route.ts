import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole("ADMIN");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const customer = await prisma.user.findFirst({
    where: { id, role: "CUSTOMER" },
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
      address: true,
      role: true,
      status: true,
      createdAt: true,
      orders: {
        orderBy: { createdAt: "desc" },
        include: {
          payment: true,
          items: true,
        },
      },
    },
  });

  if (!customer) {
    return NextResponse.json(
      { error: "Không tìm thấy khách hàng." },
      { status: 404 }
    );
  }

  return NextResponse.json(
    { customer },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole("ADMIN");
  if (auth.error) return auth.error;

  const { id } = await context.params;

  // BR-GEN-06: Admin không được tự khóa tài khoản đang đăng nhập
  if (id === auth.user.id) {
    return NextResponse.json(
      { error: "Không thể tự khóa tài khoản quản trị đang đăng nhập." },
      { status: 403 }
    );
  }

  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) {
    return NextResponse.json(
      { error: "Không tìm thấy tài khoản." },
      { status: 404 }
    );
  }

  // BR-AUTH-14: Admin chỉ được khóa hoặc mở khóa tài khoản Customer
  if (target.role !== "CUSTOMER") {
    return NextResponse.json(
      { error: "Chỉ được phép khóa hoặc mở khóa tài khoản khách hàng." },
      { status: 403 }
    );
  }

  const body = await request.json();
  const nextStatus = body.status;
  if (nextStatus !== "ACTIVE" && nextStatus !== "LOCKED") {
    return NextResponse.json(
      { error: "Trạng thái tài khoản không hợp lệ." },
      { status: 400 }
    );
  }

  // BR-AUTH-09, BR-AUTH-10, BR-AUTH-11: Khóa tài khoản thu hồi toàn bộ phiên, không xóa dữ liệu lịch sử
  const updated = await prisma.$transaction(async (tx) => {
    const user = await tx.user.update({
      where: { id },
      data: { status: nextStatus },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        address: true,
        role: true,
        status: true,
        createdAt: true,
      },
    });

    if (nextStatus === "LOCKED") {
      await tx.session.deleteMany({ where: { userId: id } });
    }

    return user;
  });

  return NextResponse.json({
    message:
      nextStatus === "LOCKED"
        ? "Đã khóa tài khoản khách hàng."
        : "Đã mở khóa tài khoản khách hàng.",
    customer: updated,
  });
}
