import crypto from "crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "./prisma";

export const SESSION_COOKIE_NAME = "platd_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  address: string | null;
  role: "CUSTOMER" | "ADMIN";
  status: "ACTIVE" | "LOCKED";
  createdAt: Date;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSession(userId: string): Promise<string> {
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await prisma.session.create({
    data: { token, userId, expiresAt },
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });

  return token;
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (token) {
    await prisma.session.deleteMany({ where: { token } });
  }
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { token },
    include: {
      user: {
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
      },
    },
  });

  if (!session) return null;

  if (session.expiresAt < new Date()) {
    await prisma.session.deleteMany({ where: { token } });
    return null;
  }

  // BR-AUTH-09: Nếu tài khoản đang đăng nhập bị khóa, phiên hiện tại mất hiệu lực
  if (session.user.status !== "ACTIVE") {
    await prisma.session.deleteMany({ where: { userId: session.userId } });
    return null;
  }

  return session.user as AuthUser;
}

export async function requireAuth(): Promise<
  { user: AuthUser; error: null } | { user: null; error: NextResponse }
> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      user: null,
      error: NextResponse.json(
        { error: "Vui lòng đăng nhập để tiếp tục." },
        { status: 401 }
      ),
    };
  }
  return { user, error: null };
}

export async function requireRole(
  role: "CUSTOMER" | "ADMIN",
  forbiddenMessage = "Bạn không có quyền thực hiện thao tác này."
): Promise<
  { user: AuthUser; error: null } | { user: null; error: NextResponse }
> {
  const auth = await requireAuth();
  if (auth.error) return auth;

  if (auth.user.role !== role) {
    return {
      user: null,
      error: NextResponse.json({ error: forbiddenMessage }, { status: 403 }),
    };
  }
  return { user: auth.user, error: null };
}
