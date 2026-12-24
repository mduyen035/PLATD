"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  RotateCcw,
  ShoppingBag,
  Store,
  Tag,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "./AuthContext";
import { useToast } from "./ToastContext";

const ADMIN_NAV = [
  { href: "/admin", label: "Tổng quan", icon: LayoutDashboard },
  { href: "/admin/categories", label: "Danh mục sản phẩm", icon: FolderTree },
  { href: "/admin/products", label: "Sản phẩm & Tồn kho", icon: ShoppingBag },
  { href: "/admin/orders", label: "Quản lý đơn hàng", icon: Package },
  { href: "/admin/returns", label: "Quản lý trả hàng", icon: RotateCcw },
  { href: "/admin/coupons", label: "Quản lý khuyến mãi", icon: Tag },
  { href: "/admin/customers", label: "Quản lý khách hàng", icon: Users },
  { href: "/admin/revenue", label: "Thống kê doanh thu", icon: BarChart3 },
];

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const { showToast } = useToast();
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      router.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
    }
  }, [loading, user, router, pathname]);

  const handleLogout = async () => {
    await logout();
    showToast("Đã đăng xuất khỏi trang quản trị.", "info");
    router.push("/login");
    router.refresh();
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory text-sm text-chocolate/70">
        Đang kiểm tra quyền quản trị...
      </div>
    );
  }

  if (!user) return null;

  if (user.role !== "ADMIN") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-ivory px-4 text-center">
        <div className="card-luxury max-w-md p-8">
          <h1 className="font-serif text-2xl font-medium text-chocolate-dark">
            403 — Không có quyền truy cập
          </h1>
          <p className="mt-2 text-sm text-chocolate/70">
            Bạn không có quyền truy cập vào khu vực quản trị hệ thống PLATD.
          </p>
          <Link href="/" className="btn-primary mt-6">
            Quay về trang chủ
          </Link>
        </div>
      </div>
    );
  }

  const NavItems = () => (
    <nav className="flex-1 space-y-1 px-3 py-4">
      {ADMIN_NAV.map((item) => {
        const Icon = item.icon;
        const active =
          item.href === "/admin"
            ? pathname === "/admin"
            : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setSidebarOpen(false)}
            className={`flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm transition-colors ${
              active
                ? "bg-champagne/20 font-medium text-champagne"
                : "text-ivory/75 hover:bg-white/5 hover:text-ivory"
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-ivory">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col bg-chocolate-dark text-ivory lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-ivory/10 px-5">
          <span className="font-serif text-xl tracking-[0.2em] text-champagne">
            PLATD
          </span>
          <span className="rounded bg-champagne/15 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-champagne">
            Admin
          </span>
        </div>

        <NavItems />

        <div className="border-t border-ivory/10 p-3">
          <div className="mb-2 px-3 py-1">
            <p className="truncate text-xs font-medium text-ivory">{user.fullName}</p>
            <p className="truncate text-[11px] text-ivory/55">{user.email}</p>
          </div>
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs text-ivory/75 hover:bg-white/5 hover:text-ivory"
          >
            <Store className="h-4 w-4" />
            Xem trang bán hàng
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-1 flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs text-red-300 hover:bg-red-950/50"
          >
            <LogOut className="h-4 w-4" />
            Đăng xuất
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 flex w-64 flex-col bg-chocolate-dark text-ivory">
            <div className="flex h-16 items-center justify-between border-b border-ivory/10 px-5">
              <span className="font-serif text-xl tracking-[0.2em] text-champagne">
                PLATD Admin
              </span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="text-ivory/70 hover:text-ivory"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <NavItems />
            <div className="border-t border-ivory/10 p-3">
              <Link
                href="/"
                onClick={() => setSidebarOpen(false)}
                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs text-ivory/75 hover:bg-white/5"
              >
                <Store className="h-4 w-4" />
                Xem trang bán hàng
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="mt-1 flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs text-red-300 hover:bg-red-950/50"
              >
                <LogOut className="h-4 w-4" />
                Đăng xuất
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-chocolate/10 bg-white px-4 lg:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="rounded-lg p-1.5 text-chocolate hover:bg-ivory-warm"
            aria-label="Mở menu quản trị"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="font-serif text-lg tracking-[0.18em] text-chocolate">
            PLATD ADMIN
          </span>
          <Link href="/" className="text-xs font-medium text-chocolate underline">
            Cửa hàng
          </Link>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
