"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Menu,
  Search,
  User,
  ShoppingBag,
  X,
  LogOut,
  Shield,
  Package,
  RotateCcw,
  UserCircle,
} from "lucide-react";
import { useAuth } from "./AuthContext";
import { useToast } from "./ToastContext";

export function Header() {
  const { user, cartCount, logout } = useAuth();
  const { showToast } = useToast();
  const pathname = usePathname();
  const router = useRouter();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const handleLogout = async () => {
    setAccountMenuOpen(false);
    setMobileMenuOpen(false);
    await logout();
    showToast("Đã đăng xuất khỏi tài khoản.", "info");
    router.push("/");
    router.refresh();
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchOpen(false);
    const trimmed = searchQuery.trim();
    router.push(trimmed ? `/products?q=${encodeURIComponent(trimmed)}` : "/products");
  };

  const navLinks = [
    { href: "/", label: "Trang chủ" },
    { href: "/products", label: "Sản phẩm" },
    { href: "/products?category=CAT-01", label: "Giày cao gót nữ" },
    { href: "/products?category=CAT-02", label: "Sandal nữ" },
    { href: "/products?category=CAT-03", label: "Giày tây nam" },
    { href: "/products?category=CAT-04", label: "Giày Loafer nam" },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-chocolate/10 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Left: Mobile Menu + Brand Logo */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="rounded-lg p-1.5 text-chocolate hover:bg-ivory-warm lg:hidden"
            aria-label="Mở thực đơn"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <Link
            href="/"
            className="flex items-center gap-2 transition-opacity hover:opacity-85"
          >
            <img
              src="/images/brand/dp-monogram.png"
              alt="DP Monogram"
              className="h-8 w-auto object-contain sm:h-9"
            />
            <span className="font-serif text-xl font-medium tracking-[0.18em] text-chocolate sm:text-2xl">
              PLATD
            </span>
          </Link>
        </div>

        {/* Center: Desktop Nav */}
        <nav className="hidden items-center gap-6 lg:flex">
          {navLinks.map((link) => {
            const active =
              link.href === "/"
                ? pathname === "/"
                : pathname === "/products" && link.href === "/products";
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`text-sm transition-colors ${
                  active
                    ? "font-medium text-chocolate underline decoration-gold underline-offset-8"
                    : "text-chocolate/75 hover:text-chocolate"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Right: Search, Account, Cart */}
        <div className="flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={() => setSearchOpen(!searchOpen)}
            className="rounded-full p-2 text-chocolate transition-colors hover:bg-ivory-warm"
            aria-label="Tìm kiếm sản phẩm"
          >
            <Search className="h-5 w-5 stroke-[1.6]" />
          </button>

          {/* Account Menu */}
          <div className="relative">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen(!accountMenuOpen)}
                  className="flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-sm text-chocolate transition-colors hover:bg-ivory-warm"
                  aria-label="Tài khoản"
                >
                  <User className="h-5 w-5 stroke-[1.6]" />
                  <span className="hidden max-w-[120px] truncate text-xs font-medium md:inline">
                    {user.fullName}
                  </span>
                </button>
                {accountMenuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setAccountMenuOpen(false)}
                    />
                    <div className="absolute right-0 z-50 mt-2 w-60 rounded-xl border border-chocolate/10 bg-white py-2 shadow-xl">
                      <div className="border-b border-chocolate/10 px-4 py-2.5">
                        <p className="truncate text-sm font-semibold text-chocolate-dark">
                          {user.fullName}
                        </p>
                        <p className="truncate text-xs text-chocolate/60">{user.email}</p>
                        <span className="mt-1 inline-block rounded bg-ivory-warm px-2 py-0.5 text-[11px] font-medium text-chocolate">
                          {user.role === "ADMIN" ? "Quản trị viên" : "Khách hàng"}
                        </span>
                      </div>

                      {user.role === "ADMIN" ? (
                        <Link
                          href="/admin"
                          onClick={() => setAccountMenuOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-chocolate hover:bg-ivory-warm"
                        >
                          <Shield className="h-4 w-4" />
                          Trang quản trị
                        </Link>
                      ) : (
                        <>
                          <Link
                            href="/account"
                            onClick={() => setAccountMenuOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-chocolate hover:bg-ivory-warm"
                          >
                            <UserCircle className="h-4 w-4" />
                            Tài khoản của tôi
                          </Link>
                          <Link
                            href="/orders"
                            onClick={() => setAccountMenuOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-chocolate hover:bg-ivory-warm"
                          >
                            <Package className="h-4 w-4" />
                            Đơn hàng của tôi
                          </Link>
                          <Link
                            href="/returns"
                            onClick={() => setAccountMenuOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-chocolate hover:bg-ivory-warm"
                          >
                            <RotateCcw className="h-4 w-4" />
                            Yêu cầu trả hàng
                          </Link>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2.5 border-t border-chocolate/10 px-4 py-2.5 text-left text-sm text-red-700 hover:bg-red-50"
                      >
                        <LogOut className="h-4 w-4" />
                        Đăng xuất
                      </button>
                    </div>
                  </>
                )}
              </>
            ) : (
              <Link
                href="/login"
                className="flex items-center gap-1.5 rounded-full p-2 text-chocolate transition-colors hover:bg-ivory-warm sm:px-3"
                aria-label="Đăng nhập"
              >
                <User className="h-5 w-5 stroke-[1.6]" />
                <span className="hidden text-xs font-medium md:inline">Đăng nhập</span>
              </Link>
            )}
          </div>

          {/* Cart Bag Icon (Customer / Guest only — Admin doesn't use cart) */}
          {user?.role !== "ADMIN" && (
            <Link
              href={user ? "/cart" : "/login?redirect=/cart"}
              className="relative rounded-full p-2 text-chocolate transition-colors hover:bg-ivory-warm"
              aria-label="Giỏ hàng"
            >
              <ShoppingBag className="h-5 w-5 stroke-[1.6]" />
              {cartCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-chocolate px-1 text-[10px] font-semibold text-ivory">
                  {cartCount}
                </span>
              )}
            </Link>
          )}
        </div>
      </div>

      {/* Expandable Search Bar */}
      {searchOpen && (
        <div className="border-t border-chocolate/10 bg-ivory px-4 py-3">
          <form
            onSubmit={handleSearchSubmit}
            className="mx-auto flex max-w-2xl items-center gap-2"
          >
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm kiếm giày theo tên (ví dụ: Aurora, Milano Loafer, Carlo)..."
              className="input-luxury flex-1"
              autoFocus
            />
            <button type="submit" className="btn-primary shrink-0">
              Tìm kiếm
            </button>
          </form>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-chocolate/10 bg-white px-4 py-4 lg:hidden">
          <nav className="flex flex-col space-y-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-chocolate hover:bg-ivory-warm"
              >
                {link.label}
              </Link>
            ))}
            <div className="my-2 border-t border-chocolate/10" />
            {user ? (
              <>
                {user.role === "ADMIN" ? (
                  <Link
                    href="/admin"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-lg px-3 py-2.5 text-sm font-medium text-chocolate hover:bg-ivory-warm"
                  >
                    Trang quản trị
                  </Link>
                ) : (
                  <>
                    <Link
                      href="/account"
                      onClick={() => setMobileMenuOpen(false)}
                      className="rounded-lg px-3 py-2.5 text-sm text-chocolate hover:bg-ivory-warm"
                    >
                      Tài khoản của tôi
                    </Link>
                    <Link
                      href="/orders"
                      onClick={() => setMobileMenuOpen(false)}
                      className="rounded-lg px-3 py-2.5 text-sm text-chocolate hover:bg-ivory-warm"
                    >
                      Đơn hàng của tôi
                    </Link>
                    <Link
                      href="/returns"
                      onClick={() => setMobileMenuOpen(false)}
                      className="rounded-lg px-3 py-2.5 text-sm text-chocolate hover:bg-ivory-warm"
                    >
                      Yêu cầu trả hàng
                    </Link>
                  </>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-lg px-3 py-2.5 text-left text-sm text-red-700 hover:bg-red-50"
                >
                  Đăng xuất
                </button>
              </>
            ) : (
              <div className="flex gap-2 pt-1">
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="btn-primary flex-1 text-center"
                >
                  Đăng nhập
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="btn-secondary flex-1 text-center"
                >
                  Đăng ký
                </Link>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
