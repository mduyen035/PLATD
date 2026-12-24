import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { HomeFeaturedSection } from "@/components/HomeFeaturedSection";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const CATEGORY_SHOWCASE_IMAGES: Record<string, string> = {
  "CAT-01": "/images/products/sp001-aurora.jpg",
  "CAT-02": "/images/products/sp006-solenne-sandal.jpg",
  "CAT-03": "/images/products/sp011-carlo.jpg",
  "CAT-04": "/images/products/sp016-milano-loafer.jpg",
};

export default async function HomePage() {
  const [categories, rawProducts] = await Promise.all([
    prisma.category.findMany({
      orderBy: { code: "asc" },
      include: {
        _count: { select: { products: { where: { status: "ACTIVE" } } } },
      },
    }),
    prisma.product.findMany({
      where: { status: "ACTIVE" },
      orderBy: { code: "asc" },
      include: {
        category: { select: { id: true, code: true, name: true } },
        variants: true,
      },
    }),
  ]);

  const products = rawProducts.map((p) => {
    const totalStock = p.variants.reduce((sum, v) => sum + v.stock, 0);
    return {
      id: p.id,
      code: p.code,
      name: p.name,
      price: p.price,
      imageUrl: p.imageUrl,
      category: p.category,
      totalStock,
      outOfStock: totalStock <= 0,
      colors: Array.from(new Set(p.variants.map((v) => v.color))),
    };
  });

  const milanoProduct = products.find((p) => p.code === "SP016");

  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className="flex-1">
        {/* Hero Section (Quiet Luxury — inspired by PLATD Milano Loafer mockup) */}
        <section className="relative overflow-hidden bg-gradient-to-b from-[#F5E9DA] via-[#F4E6D6] to-[#FAF8F5]">
          <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 sm:pt-14 lg:px-8 lg:py-16">
            <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
              <div className="text-center lg:col-span-5 lg:text-left">
                <p className="text-xs font-medium uppercase tracking-[0.24em] text-chocolate/70">
                  Bộ sưu tập giày da
                </p>
                <h1 className="mt-3 font-serif text-4xl font-medium leading-tight text-chocolate-dark sm:text-5xl lg:text-6xl">
                  Milano Loafer
                </h1>
                <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-chocolate/80 sm:text-base lg:mx-0">
                  Da nâu espresso, điểm nhấn khóa vàng. Chế tác tinh xảo theo tinh thần
                  Quiet Luxury &amp; Modern Elegance.
                </p>
                <div className="mt-7 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
                  <Link
                    href={milanoProduct ? `/products/${milanoProduct.id}` : "/products"}
                    className="btn-primary px-7 py-3 text-sm"
                  >
                    Xem sản phẩm
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link href="/products" className="btn-secondary px-6 py-3 text-sm">
                    Tất cả thiết kế
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-7">
                <div className="overflow-hidden rounded-2xl border border-chocolate/10 bg-ivory-warm shadow-[0_20px_50px_rgba(59,35,20,0.12)]">
                  <img
                    src="/images/brand/hero-milano-loafer.jpg"
                    alt="Milano Loafer — PLATD"
                    className="aspect-[16/10] w-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4 Official Categories */}
        <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-gold">
                Danh mục chính
              </p>
              <h2 className="mt-1 font-serif text-2xl font-medium text-chocolate-dark sm:text-3xl">
                Phong cách cho Nam &amp; Nữ
              </h2>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/products?category=${cat.code}`}
                className="group relative overflow-hidden rounded-2xl border border-chocolate/10 bg-ivory-warm"
              >
                <div className="aspect-[4/3] overflow-hidden">
                  <img
                    src={
                      CATEGORY_SHOWCASE_IMAGES[cat.code] ??
                      "/images/products/sp001-aurora.jpg"
                    }
                    alt={cat.name}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="bg-white p-4">
                  <h3 className="font-serif text-base font-medium text-chocolate-dark group-hover:text-chocolate sm:text-lg">
                    {cat.name}
                  </h3>
                  <p className="mt-0.5 text-xs text-chocolate/60">
                    {cat._count.products} thiết kế đang bán
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Featured Products with Category Tabs */}
        <HomeFeaturedSection categories={categories} products={products} />

        {/* Brand Editorial Section */}
        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="overflow-hidden rounded-3xl border border-chocolate/10 bg-white shadow-[0_12px_40px_rgba(38,21,11,0.06)]">
            <div className="grid grid-cols-1 lg:grid-cols-2">
              <div className="relative min-h-[280px] bg-chocolate-dark">
                <img
                  src="/images/brand/platd-box.jpg"
                  alt="Hộp giày cao cấp PLATD"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-col justify-center p-8 sm:p-12 lg:p-14">
                <img
                  src="/images/brand/platd-logo.png"
                  alt="Logo PLATD"
                  className="h-20 w-auto self-start object-contain"
                />
                <h2 className="mt-6 font-serif text-2xl font-medium text-chocolate-dark sm:text-3xl">
                  Vẻ đẹp của sự tối giản &amp; chuẩn mực thủ công
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-chocolate/75 sm:text-base">
                  Mỗi đôi giày tại PLATD được tuyển chọn từ chất liệu da cao cấp,
                  hoàn thiện tỉ mỉ đến từng đường kim mũi chỉ. Trải nghiệm mua sắm
                  trực tuyến minh bạch với chính sách miễn phí giao hàng toàn quốc và
                  hỗ trợ trả hàng trong 3 ngày lịch.
                </p>
                <div className="mt-8 grid grid-cols-3 gap-4 border-t border-chocolate/10 pt-6 text-center sm:text-left">
                  <div>
                    <p className="font-serif text-xl font-semibold text-chocolate">0đ</p>
                    <p className="mt-0.5 text-xs text-chocolate/60">Phí vận chuyển</p>
                  </div>
                  <div>
                    <p className="font-serif text-xl font-semibold text-chocolate">3 ngày</p>
                    <p className="mt-0.5 text-xs text-chocolate/60">Hỗ trợ trả đơn</p>
                  </div>
                  <div>
                    <p className="font-serif text-xl font-semibold text-chocolate">35–44</p>
                    <p className="mt-0.5 text-xs text-chocolate/60">Đa dạng kích cỡ</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
