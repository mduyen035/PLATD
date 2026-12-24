import { NextResponse } from "next/server";
import { destroySession } from "@/lib/auth";

export async function POST() {
  try {
    await destroySession();
    return NextResponse.json({ message: "Đăng xuất thành công." });
  } catch {
    return NextResponse.json(
      { error: "Đã xảy ra lỗi khi đăng xuất." },
      { status: 500 }
    );
  }
}
