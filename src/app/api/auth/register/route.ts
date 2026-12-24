import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, hashPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  validateEmail,
  validateFullName,
  validatePassword,
  validatePhone,
} from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    // Permission Matrix: chỉ Guest được đăng ký
    const existingSessionUser = await getCurrentUser();
    if (existingSessionUser) {
      return NextResponse.json(
        { error: "Bạn đã đăng nhập, không thể đăng ký tài khoản mới." },
        { status: 403 }
      );
    }

    const body = await request.json();

    const fullNameRes = validateFullName(body.fullName);
    if (!fullNameRes.ok) {
      return NextResponse.json({ error: fullNameRes.error, field: "fullName" }, { status: 400 });
    }

    const emailRes = validateEmail(body.email);
    if (!emailRes.ok) {
      return NextResponse.json({ error: emailRes.error, field: "email" }, { status: 400 });
    }

    const phoneRes = validatePhone(body.phone);
    if (!phoneRes.ok) {
      return NextResponse.json({ error: phoneRes.error, field: "phone" }, { status: 400 });
    }

    const passwordRes = validatePassword(body.password);
    if (!passwordRes.ok) {
      return NextResponse.json({ error: passwordRes.error, field: "password" }, { status: 400 });
    }

    if (typeof body.confirmPassword !== "string" || body.confirmPassword.length === 0) {
      return NextResponse.json(
        { error: "Vui lòng nhập xác nhận mật khẩu.", field: "confirmPassword" },
        { status: 400 }
      );
    }
    if (body.confirmPassword !== passwordRes.value) {
      return NextResponse.json(
        { error: "Mật khẩu xác nhận không khớp.", field: "confirmPassword" },
        { status: 400 }
      );
    }

    // BR-AUTH-01 & BR-AUTH-03: Email duy nhất (đã lowercase)
    const emailExists = await prisma.user.findUnique({
      where: { email: emailRes.value },
      select: { id: true },
    });
    if (emailExists) {
      return NextResponse.json(
        { error: "Email đã được sử dụng.", field: "email" },
        { status: 409 }
      );
    }

    // BR-AUTH-02: Số điện thoại duy nhất
    const phoneExists = await prisma.user.findUnique({
      where: { phone: phoneRes.value },
      select: { id: true },
    });
    if (phoneExists) {
      return NextResponse.json(
        { error: "Số điện thoại đã được sử dụng.", field: "phone" },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(passwordRes.value);

    // BR-AUTH-04 & BR-AUTH-05: Role mặc định CUSTOMER, Status mặc định ACTIVE
    await prisma.user.create({
      data: {
        fullName: fullNameRes.value,
        email: emailRes.value,
        phone: phoneRes.value,
        passwordHash,
        role: "CUSTOMER",
        status: "ACTIVE",
      },
    });

    return NextResponse.json(
      { message: "Đăng ký tài khoản thành công." },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Đã xảy ra lỗi khi đăng ký tài khoản. Vui lòng thử lại." },
      { status: 500 }
    );
  }
}
