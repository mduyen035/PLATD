import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { validateAddress, validateFullName } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireRole("CUSTOMER");
  if (auth.error) return auth.error;

  return NextResponse.json(
    { user: auth.user },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function PUT(request: NextRequest) {
  const auth = await requireRole("CUSTOMER");
  if (auth.error) return auth.error;

  try {
    const body = await request.json();

    // BR-AUTH-06 & BR-AUTH-07: Chỉ cập nhật họ tên và địa chỉ
    const fullNameRes = validateFullName(body.fullName);
    if (!fullNameRes.ok) {
      return NextResponse.json(
        { error: fullNameRes.error, field: "fullName" },
        { status: 400 }
      );
    }

    const addressRes = validateAddress(body.address);
    if (!addressRes.ok) {
      return NextResponse.json(
        { error: addressRes.error, field: "address" },
        { status: 400 }
      );
    }

    const updated = await prisma.user.update({
      where: { id: auth.user.id },
      data: {
        fullName: fullNameRes.value,
        address: addressRes.value,
      },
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

    return NextResponse.json({
      message: "Cập nhật thông tin thành công.",
      user: updated,
    });
  } catch {
    return NextResponse.json(
      { error: "Không thể cập nhật thông tin cá nhân." },
      { status: 500 }
    );
  }
}
