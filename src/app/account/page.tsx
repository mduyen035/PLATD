"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Package, RotateCcw, UserCircle } from "lucide-react";
import { useAuth } from "@/components/AuthContext";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { useToast } from "@/components/ToastContext";
import { validateAddress, validateFullName } from "@/lib/validation";

export default function AccountPage() {
  const { user, loading, refreshAuth } = useAuth();
  const { showToast } = useToast();
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [address, setAddress] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login?redirect=/account");
      return;
    }
    if (user.role !== "CUSTOMER") {
      router.replace("/admin");
      return;
    }
    setFullName(user.fullName);
    setAddress(user.address ?? "");
  }, [loading, user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    const nameRes = validateFullName(fullName);
    if (!nameRes.ok) errs.fullName = nameRes.error;
    const addrRes = validateAddress(address);
    if (!addrRes.ok) errs.address = addrRes.error;
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, address }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.field) setErrors({ [data.field]: data.error });
        else showToast(data.error ?? "Cập nhật thất bại.", "error");
        return;
      }
      await refreshAuth();
      showToast(data.message ?? "Cập nhật thông tin thành công.", "success");
    } catch {
      showToast("Không thể kết nối đến máy chủ.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !user || user.role !== "CUSTOMER") {
    return (
      <div className="flex min-h-screen flex-col">
        <Header />
        <main className="mx-auto max-w-4xl flex-1 px-4 py-12 text-sm text-chocolate/60">
          Đang tải thông tin tài khoản...
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="font-serif text-3xl font-medium text-chocolate-dark">
          Tài khoản của tôi
        </h1>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-12">
          {/* Sidebar links */}
          <aside className="md:col-span-4">
            <div className="card-luxury p-4">
              <div className="border-b border-chocolate/10 pb-4">
                <p className="font-serif text-lg font-medium text-chocolate-dark">
                  {user.fullName}
                </p>
                <p className="text-xs text-chocolate/60">{user.email}</p>
              </div>
              <nav className="mt-3 space-y-1 text-sm">
                <Link
                  href="/account"
                  className="flex items-center gap-2.5 rounded-lg bg-ivory-warm px-3 py-2.5 font-medium text-chocolate"
                >
                  <UserCircle className="h-4 w-4" />
                  Hồ sơ cá nhân
                </Link>
                <Link
                  href="/orders"
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-chocolate/75 hover:bg-ivory-warm hover:text-chocolate"
                >
                  <Package className="h-4 w-4" />
                  Đơn hàng của tôi
                </Link>
                <Link
                  href="/returns"
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-chocolate/75 hover:bg-ivory-warm hover:text-chocolate"
                >
                  <RotateCcw className="h-4 w-4" />
                  Yêu cầu trả hàng
                </Link>
              </nav>
            </div>
          </aside>

          {/* Profile Form (BR-AUTH-06: Chỉ sửa họ tên và địa chỉ; email & SĐT chỉ đọc) */}
          <section className="md:col-span-8">
            <div className="card-luxury p-6 sm:p-8">
              <h2 className="font-serif text-xl font-medium text-chocolate-dark">
                Cập nhật thông tin cá nhân
              </h2>
              <p className="mt-1 text-xs text-chocolate/60">
                Email và số điện thoại ở chế độ chỉ đọc. Địa chỉ được dùng để tự động điền
                khi đặt hàng và không làm thay đổi các đơn hàng đã tạo trước đó.
              </p>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
                <div>
                  <label className="mb-1 block text-xs font-medium text-chocolate-dark">
                    Email (chỉ đọc)
                  </label>
                  <input
                    type="email"
                    value={user.email}
                    disabled
                    className="input-luxury"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-chocolate-dark">
                    Số điện thoại (chỉ đọc)
                  </label>
                  <input
                    type="tel"
                    value={user.phone}
                    disabled
                    className="input-luxury"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-chocolate-dark">
                    Họ tên <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="input-luxury"
                  />
                  {errors.fullName && (
                    <p className="mt-1 text-xs text-red-700">{errors.fullName}</p>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-chocolate-dark">
                    Địa chỉ nhận hàng mặc định (10–200 ký tự){" "}
                    <span className="text-red-600">*</span>
                  </label>
                  <textarea
                    rows={3}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Nhập địa chỉ nhận hàng đầy đủ..."
                    className="input-luxury"
                  />
                  {errors.address && (
                    <p className="mt-1 text-xs text-red-700">{errors.address}</p>
                  )}
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-primary px-6"
                  >
                    {submitting ? "Đang lưu..." : "Lưu thay đổi"}
                  </button>
                </div>
              </form>
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
