"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthContext";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { useToast } from "@/components/ToastContext";
import {
  validateEmail,
  validateFullName,
  validatePassword,
  validatePhone,
} from "@/lib/validation";

export default function RegisterPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      router.replace(user.role === "ADMIN" ? "/admin" : "/");
    }
  }, [loading, user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGeneralError(null);
    const errors: Record<string, string> = {};

    const nameRes = validateFullName(fullName);
    if (!nameRes.ok) errors.fullName = nameRes.error;

    const emailRes = validateEmail(email);
    if (!emailRes.ok) errors.email = emailRes.error;

    const phoneRes = validatePhone(phone);
    if (!phoneRes.ok) errors.phone = phoneRes.error;

    const passRes = validatePassword(password);
    if (!passRes.ok) errors.password = passRes.error;

    if (!confirmPassword) {
      errors.confirmPassword = "Vui lòng nhập xác nhận mật khẩu.";
    } else if (confirmPassword !== password) {
      errors.confirmPassword = "Mật khẩu xác nhận không khớp.";
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          phone,
          password,
          confirmPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.field) {
          setFieldErrors({ [data.field]: data.error });
        } else {
          setGeneralError(data.error ?? "Đăng ký không thành công.");
        }
        return;
      }

      showToast(data.message ?? "Đăng ký tài khoản thành công.", "success");
      router.push("/login");
    } catch {
      setGeneralError("Không thể kết nối đến máy chủ.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
        <div className="card-luxury p-7 sm:p-9">
          <div className="flex flex-col items-center text-center">
            <img
              src="/images/brand/platd-logo.png"
              alt="PLATD"
              className="h-16 w-auto object-contain"
            />
            <h1 className="mt-4 font-serif text-2xl font-medium text-chocolate-dark">
              Đăng ký tài khoản
            </h1>
            <p className="mt-1 text-sm text-chocolate/65">
              Trở thành khách hàng của PLATD
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label
                htmlFor="fullName"
                className="mb-1 block text-xs font-medium text-chocolate-dark"
              >
                Họ tên <span className="text-red-600">*</span>
              </label>
              <input
                id="fullName"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nguyễn Văn An"
                className="input-luxury"
              />
              {fieldErrors.fullName && (
                <p className="mt-1 text-xs text-red-700">{fieldErrors.fullName}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="email"
                className="mb-1 block text-xs font-medium text-chocolate-dark"
              >
                Email <span className="text-red-600">*</span>
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tenban@email.com"
                className="input-luxury"
              />
              {fieldErrors.email && (
                <p className="mt-1 text-xs text-red-700">{fieldErrors.email}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="phone"
                className="mb-1 block text-xs font-medium text-chocolate-dark"
              >
                Số điện thoại <span className="text-red-600">*</span>
              </label>
              <input
                id="phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0901234567"
                className="input-luxury"
              />
              {fieldErrors.phone && (
                <p className="mt-1 text-xs text-red-700">{fieldErrors.phone}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1 block text-xs font-medium text-chocolate-dark"
              >
                Mật khẩu (8–64 ký tự) <span className="text-red-600">*</span>
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu từ 8 đến 64 ký tự"
                className="input-luxury"
              />
              {fieldErrors.password && (
                <p className="mt-1 text-xs text-red-700">{fieldErrors.password}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="confirmPassword"
                className="mb-1 block text-xs font-medium text-chocolate-dark"
              >
                Xác nhận mật khẩu <span className="text-red-600">*</span>
              </label>
              <input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Nhập lại mật khẩu"
                className="input-luxury"
              />
              {fieldErrors.confirmPassword && (
                <p className="mt-1 text-xs text-red-700">
                  {fieldErrors.confirmPassword}
                </p>
              )}
            </div>

            {generalError && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
              >
                {generalError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="btn-primary w-full py-3"
            >
              {submitting ? "Đang tạo tài khoản..." : "Đăng ký"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-chocolate/70">
            Đã có tài khoản?{" "}
            <Link
              href="/login"
              className="font-medium text-chocolate underline decoration-gold underline-offset-4 hover:text-chocolate-dark"
            >
              Đăng nhập
            </Link>
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}
