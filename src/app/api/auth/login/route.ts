import { NextRequest, NextResponse } from "next/server";
import { createSession, getCurrentUser, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const existingUser = await getCurrentUser();
    if (existingUser) {
      return NextResponse.json(
        { error: "Bạn đã đăng nhập vào hệ thống." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const rawIdentifier = typeof body.identifier === "string" ? body.identifier.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!rawIdentifier) {
      return NextResponse.json(
        { error: "Vui lòng nhập email hoặc số điện thoại.", field: "identifier" },
        { status: 400 }
      );
    }
    if (!password) {
      return NextResponse.json(
        { error: "Vui lòng nhập mật khẩu.", field: "password" },
        { status: 400 }
      );
    }

    const lowerIdentifier = rawIdentifier.toLowerCase();

    const user = await prisma.user.findFirst({
      where: {
        OR: [{ email: lowerIdentifier }, { phone: rawIdentifier }],
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Thông tin đăng nhập không chính xác." },
        { status: 401 }
      );
    }

    const validPassword = await verifyPassword(password, user.passwordHash);
    if (!validPassword) {
      return NextResponse.json(
        { error: "Thông tin đăng nhập không chính xác." },
        { status: 401 }
      );
    }

    // BR-AUTH-08: Tài khoản bị khóa sau khi xác thực đúng
    if (user.status !== "ACTIVE") {
      return NextResponse.json(
        { error: "Tài khoản của bạn đã bị khóa." },
        { status: 403 }
      );
    }

    await createSession(user.id);

    return NextResponse.json({
      message: "Đăng nhập thành công.",
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        address: user.address,
        role: user.role,
        status: user.status,
      },
      redirectTo: user.role === "ADMIN" ? "/admin" : "/",
    });
  } catch {
    return NextResponse.json(
      { error: "Đã xảy ra lỗi khi đăng nhập. Vui lòng thử lại." },
      { status: 500 }
    );
  }
}
