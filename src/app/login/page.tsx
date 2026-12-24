"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/components/AuthContext";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { useToast } from "@/components/ToastContext";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading, refreshAuth } = useAuth();
  const { showToast } = useToast();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const redirectParam = searchParams.get("redirect");

  useEffect(() => {
    if (!loading && user) {
      router.replace(user.role === "ADMIN" ? "/admin" : "/");
    }
  }, [loading, user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!identifier.trim()) {
      setError("Vui lòng nhập email hoặc số điện thoại.");
      return;
    }
    if (!password) {
      setError("Vui lòng nhập mật khẩu.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: identifier.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Thông tin đăng nhập không chính xác.");
        return;
      }

      await refreshAuth();
      showToast("Đăng nhập thành công.", "success");

      if (data.user?.role === "ADMIN") {
        router.push("/admin");
      } else if (redirectParam && redirectParam.startsWith("/")) {
        router.push(redirectParam);
      } else {
        router.push("/");
      }
      router.refresh();
    } catch {
      setError("Không thể kết nối đến máy chủ.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12">
      <div className="card-luxury p-7 sm:p-9">
        <div className="flex flex-col items-center text-center">
          <img
            src="/images/brand/platd-logo.png"
            alt="PLATD"
            className="h-20 w-auto object-contain"
          />
          <h1 className="mt-5 font-serif text-2xl font-medium text-chocolate-dark">
            Đăng nhập
          </h1>
          <p className="mt-1.5 text-sm text-chocolate/65">
            Đăng nhập bằng email hoặc số điện thoại của bạn
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4" noValidate>
          <div>
            <label
              htmlFor="identifier"
              className="mb-1.5 block text-xs font-medium text-chocolate-dark"
            >
              Email hoặc Số điện thoại <span className="text-red-600">*</span>
            </label>
            <input
              id="identifier"
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="email@domain.com hoặc 09xxxxxxxx"
              className="input-luxury"
              autoComplete="username"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-xs font-medium text-chocolate-dark"
            >
              Mật khẩu <span className="text-red-600">*</span>
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Nhập mật khẩu"
              className="input-luxury"
              autoComplete="current-password"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="btn-primary w-full py-3"
          >
            {submitting ? "Đang xác thực..." : "Đăng nhập"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-chocolate/70">
          Chưa có tài khoản?{" "}
          <Link
            href="/register"
            className="font-medium text-chocolate underline decoration-gold underline-offset-4 hover:text-chocolate-dark"
          >
            Đăng ký ngay
          </Link>
        </p>

        {/* Demo credentials for testing & evaluation (NFR-10) */}
        <div className="mt-6 rounded-xl border border-chocolate/10 bg-ivory-warm/70 p-3.5 text-xs text-chocolate/75">
          <p className="font-semibold text-chocolate">Tài khoản demo kiểm thử:</p>
          <div className="mt-1.5 space-y-1">
            <p>
              <strong>Khách hàng:</strong>{" "}
              <button
                type="button"
                onClick={() => {
                  setIdentifier("khachhang@platd.vn");
                  setPassword("Customer@123");
                }}
                className="underline hover:text-chocolate-dark"
              >
                khachhang@platd.vn
              </button>{" "}
              / <code>Customer@123</code>
            </p>
            <p>
              <strong>Quản trị viên:</strong>{" "}
              <button
                type="button"
                onClick={() => {
                  setIdentifier("admin@platd.vn");
                  setPassword("Admin@1234");
                }}
                className="underline hover:text-chocolate-dark"
              >
                admin@platd.vn
              </button>{" "}
              / <code>Admin@1234</code>
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <Suspense fallback={<div className="flex-1" />}>
        <LoginForm />
      </Suspense>
      <Footer />
    </div>
  );
}
