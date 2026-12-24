import React from "react";
import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-20 border-t border-chocolate/10 bg-chocolate-dark text-ivory/85">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-2.5">
              <span className="font-serif text-2xl tracking-[0.22em] text-champagne">
                PLATD
              </span>
            </div>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-ivory/70">
              Thương hiệu giày dép da thời trang cao cấp mang tinh thần Quiet Luxury &amp;
              Modern Elegance — chế tác tinh xảo cho từng bước chân thanh lịch.
            </p>
          </div>

          {/* Categories */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-champagne">
              Danh mục sản phẩm
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-ivory/75">
              <li>
                <Link href="/products?category=CAT-01" className="hover:text-champagne">
                  Giày cao gót nữ
                </Link>
              </li>
              <li>
                <Link href="/products?category=CAT-02" className="hover:text-champagne">
                  Sandal nữ
                </Link>
              </li>
              <li>
                <Link href="/products?category=CAT-03" className="hover:text-champagne">
                  Giày tây nam
                </Link>
              </li>
              <li>
                <Link href="/products?category=CAT-04" className="hover:text-champagne">
                  Giày Loafer nam
                </Link>
              </li>
            </ul>
          </div>

          {/* Policies & Contact */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-champagne">
              Cửa hàng &amp; Chính sách
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-ivory/75">
              <li>88 Đồng Khởi, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh</li>
              <li>Miễn phí vận chuyển toàn quốc (0đ)</li>
              <li>Hỗ trợ trả toàn bộ đơn trong 3 ngày lịch kể từ ngày nhận hàng</li>
              <li>Thanh toán COD hoặc Chuyển khoản QR mô phỏng</li>
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-ivory/10 pt-6 text-center text-xs text-ivory/50">
          © {new Date().getFullYear()} PLATD — Premium Footwear E-Commerce System. Môi trường học tập và kiểm thử.
        </div>
      </div>
    </footer>
  );
}
