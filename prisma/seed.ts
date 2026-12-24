import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function normalize(input: string): string {
  return input.trim().replace(/\s+/g, " ").toLocaleLowerCase("vi-VN");
}

function getVietnamDateString(offsetDays = 0): string {
  const dt = new Date(Date.now() + offsetDays * 86_400_000);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(dt);
}

async function main() {
  console.log("Đang khởi tạo dữ liệu mẫu PLATD...");

  // 1. Users (Admin + Customer demo + Locked Customer)
  const adminHash = await bcrypt.hash("Admin@1234", 10);
  const customerHash = await bcrypt.hash("Customer@123", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@platd.vn" },
    update: {},
    create: {
      fullName: "Quản trị viên PLATD",
      email: "admin@platd.vn",
      phone: "0900000001",
      passwordHash: adminHash,
      address: "88 Đồng Khởi, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh",
      role: "ADMIN",
      status: "ACTIVE",
    },
  });

  const customer1 = await prisma.user.upsert({
    where: { email: "khachhang@platd.vn" },
    update: {},
    create: {
      fullName: "Nguyễn Minh Anh",
      email: "khachhang@platd.vn",
      phone: "0901234567",
      passwordHash: customerHash,
      address: "128 Đồng Khởi, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh",
      role: "CUSTOMER",
      status: "ACTIVE",
    },
  });

  const customer2 = await prisma.user.upsert({
    where: { email: "khachhang2@platd.vn" },
    update: {},
    create: {
      fullName: "Trần Hoàng Nam",
      email: "khachhang2@platd.vn",
      phone: "0909876543",
      passwordHash: customerHash,
      address: "45 Lý Tự Trọng, Phường Bến Thành, Quận 1, TP. Hồ Chí Minh",
      role: "CUSTOMER",
      status: "ACTIVE",
    },
  });

  await prisma.user.upsert({
    where: { email: "locked@platd.vn" },
    update: {},
    create: {
      fullName: "Lê Thị Thảo",
      email: "locked@platd.vn",
      phone: "0908888888",
      passwordHash: customerHash,
      address: "210 Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh",
      role: "CUSTOMER",
      status: "LOCKED",
    },
  });

  // 2. 4 Categories (MOD-02)
  const categoryDefs = [
    { code: "CAT-01", name: "Giày cao gót nữ" },
    { code: "CAT-02", name: "Sandal nữ" },
    { code: "CAT-03", name: "Giày tây nam" },
    { code: "CAT-04", name: "Giày Loafer nam" },
  ];

  const categories: Record<string, string> = {};
  for (const cat of categoryDefs) {
    const row = await prisma.category.upsert({
      where: { code: cat.code },
      update: { name: cat.name, normalizedName: normalize(cat.name) },
      create: {
        code: cat.code,
        name: cat.name,
        normalizedName: normalize(cat.name),
      },
    });
    categories[cat.code] = row.id;
  }

  // 3. 20 Luxury Footwear Products (5 per category)
  interface SeedVariant {
    color: string;
    size: number;
    stock: number;
  }
  interface SeedProduct {
    code: string;
    name: string;
    categoryCode: string;
    price: number;
    imageUrl: string;
    description: string;
    variants: SeedVariant[];
  }

  const makeVariants = (
    colors: [string, string],
    sizes: number[],
    stocks: number[]
  ): SeedVariant[] => {
    const out: SeedVariant[] = [];
    let idx = 0;
    for (const color of colors) {
      for (const size of sizes) {
        out.push({ color, size, stock: stocks[idx % stocks.length] });
        idx += 1;
      }
    }
    return out;
  };

  const productDefs: SeedProduct[] = [
    // CAT-01: Giày cao gót nữ (5)
    {
      code: "SP001",
      name: "Aurora",
      categoryCode: "CAT-01",
      price: 1_500_000,
      imageUrl: "/images/products/sp001-aurora.jpg",
      description:
        "Giày cao gót da cao cấp dành cho nữ, thiết kế mũi nhọn thanh lịch tôn dáng cùng gót nhọn 7cm vững chắc.",
      // Exact variants from Tab 3 & Tab 4 docs!
      variants: [
        { color: "Đen", size: 36, stock: 5 },
        { color: "Đen", size: 37, stock: 10 },
        { color: "Đen", size: 38, stock: 0 },
        { color: "Kem", size: 36, stock: 8 },
        { color: "Kem", size: 37, stock: 12 },
        { color: "Kem", size: 38, stock: 4 },
      ],
    },
    {
      code: "SP002",
      name: "Celeste Slingback",
      categoryCode: "CAT-01",
      price: 1_850_000,
      imageUrl: "/images/products/sp002-celeste-slingback.jpg",
      description:
        "Giày cao gót slingback da bê mềm mại, điểm nhấn khóa kim loại ánh vàng champagne tinh tế.",
      variants: makeVariants(["Trắng Ngà", "Đen"], [35, 36, 37, 38], [6, 9, 8, 5]),
    },
    {
      code: "SP003",
      name: "Vespera Pump",
      categoryCode: "CAT-01",
      price: 2_200_000,
      imageUrl: "/images/products/sp003-vespera-pump.jpg",
      description:
        "Giày cao gót mũi nhọn ánh satin sang trọng, lót da cừu êm ái cho những buổi tiệc tối đẳng cấp.",
      variants: makeVariants(["Champagne", "Đen"], [36, 37, 38, 39], [7, 10, 6, 4]),
    },
    {
      code: "SP004",
      name: "Seraphina Block Heel",
      categoryCode: "CAT-01",
      price: 1_680_000,
      imageUrl: "/images/products/sp004-seraphina-block.jpg",
      description:
        "Giày cao gót đế vuông 5cm phong cách tối giản, mang lại sự thoải mái trọn ngày làm việc tại văn phòng.",
      variants: makeVariants(
        ["Nâu Espresso", "Kem"],
        [35, 36, 37, 38, 39],
        [5, 8, 11, 7, 3]
      ),
    },
    {
      code: "SP005",
      name: "Aurelia Kitten Heel",
      categoryCode: "CAT-01",
      price: 1_950_000,
      imageUrl: "/images/products/sp005-aurelia-kitten.jpg",
      description:
        "Giày cao gót kitten heel 4.5cm phom dáng cổ điển nước Ý, đường cắt sắc sảo ôm gọn bàn chân.",
      variants: makeVariants(["Kem", "Nâu"], [36, 37, 38, 39], [9, 6, 8, 5]),
    },

    // CAT-02: Sandal nữ (5)
    {
      code: "SP006",
      name: "Solenne Strappy Sandal",
      categoryCode: "CAT-02",
      price: 1_450_000,
      imageUrl: "/images/products/sp006-solenne-sandal.jpg",
      description:
        "Sandal nữ quai mảnh da nappa cao cấp, gót thanh 6cm nhẹ nhàng phù hợp dạo phố và dự tiệc.",
      variants: makeVariants(["Kem", "Đen"], [35, 36, 37, 38], [8, 12, 9, 6]),
    },
    {
      code: "SP007",
      name: "Lumiere Heel Sandal",
      categoryCode: "CAT-02",
      price: 1_750_000,
      imageUrl: "/images/products/sp007-lumiere-sandal.jpg",
      description:
        "Sandal cao gót màu champagne ánh lụa nhẹ, khóa cài mảnh thanh lịch mang hơi thở tối giản hiện đại.",
      variants: makeVariants(["Champagne", "Trắng Ngà"], [36, 37, 38, 39], [6, 10, 7, 5]),
    },
    {
      code: "SP008",
      name: "Riviera Flat Sandal",
      categoryCode: "CAT-02",
      price: 1_290_000,
      imageUrl: "/images/products/sp008-riviera-flat.jpg",
      description:
        "Sandal đế bệt da bò thuộc thảo mộc tự nhiên, đường may thủ công tỉ mỉ cho kỳ nghỉ thư thái.",
      variants: makeVariants(
        ["Nâu", "Trắng Ngà"],
        [35, 36, 37, 38, 39],
        [7, 9, 10, 8, 4]
      ),
    },
    {
      code: "SP009",
      name: "Capri Mule Sandal",
      categoryCode: "CAT-02",
      price: 1_590_000,
      imageUrl: "/images/products/sp009-capri-mule.jpg",
      description:
        "Sandal gót trụ dáng mule xỏ tiện lợi, quai da đan chéo mềm mịn ôm chân tự nhiên.",
      variants: makeVariants(["Nâu Espresso", "Kem"], [36, 37, 38], [9, 11, 7]),
    },
    {
      code: "SP010",
      name: "Verona Ankle Sandal",
      categoryCode: "CAT-02",
      price: 1_890_000,
      imageUrl: "/images/products/sp010-verona-ankle.jpg",
      description:
        "Sandal quai cổ chân da thật cao cấp, đệm lót mềm nâng đỡ vòm chân cho bước đi tự tin.",
      variants: makeVariants(
        ["Đen", "Champagne"],
        [35, 36, 37, 38, 39],
        [4, 7, 8, 6, 5]
      ),
    },

    // CAT-03: Giày tây nam (5)
    {
      code: "SP011",
      name: "Carlo",
      categoryCode: "CAT-03",
      price: 2_000_000,
      imageUrl: "/images/products/sp011-carlo.jpg",
      description:
        "Giày tây nam Oxford da bê nguyên tấm đánh màu patina thủ công, cấu trúc đế da bền bỉ chuẩn mực quý ông.",
      variants: makeVariants(["Nâu", "Đen"], [40, 41, 42, 43], [8, 10, 9, 6]),
    },
    {
      code: "SP012",
      name: "Bellini Oxford",
      categoryCode: "CAT-03",
      price: 2_850_000,
      imageUrl: "/images/products/sp012-bellini-oxford.jpg",
      description:
        "Giày Oxford cap-toe cổ điển da bê đen mịn, đường khâu Goodyear tỉ mỉ tôn vẻ lịch lãm trang trọng.",
      variants: makeVariants(
        ["Đen", "Nâu Espresso"],
        [39, 40, 41, 42, 43],
        [5, 8, 10, 9, 4]
      ),
    },
    {
      code: "SP013",
      name: "Lorenzo Derby",
      categoryCode: "CAT-03",
      price: 2_450_000,
      imageUrl: "/images/products/sp013-lorenzo-derby.jpg",
      description:
        "Giày tây Derby mui hở linh hoạt, da bò nhập khẩu mềm mại phù hợp cả công sở lẫn gặp gỡ đối tác.",
      variants: makeVariants(
        ["Nâu Espresso", "Đen"],
        [40, 41, 42, 43, 44],
        [7, 9, 8, 6, 3]
      ),
    },
    {
      code: "SP014",
      name: "Valerio Monk Strap",
      categoryCode: "CAT-03",
      price: 3_150_000,
      imageUrl: "/images/products/sp014-valerio-monk.jpg",
      description:
        "Giày tây Double Monk Strap khóa đôi kim loại tinh xảo, da bê nâu đánh bóng thủ công đậm chất Milan.",
      variants: makeVariants(["Nâu", "Đen"], [39, 40, 41, 42], [6, 8, 7, 5]),
    },
    {
      code: "SP015",
      name: "Matteo Wholecut",
      categoryCode: "CAT-03",
      price: 3_600_000,
      imageUrl: "/images/products/sp015-matteo-wholecut.jpg",
      description:
        "Giày tây Wholecut chế tác từ một mảnh da bê liền khối không đường nối, biểu tượng của sự tinh giản đỉnh cao.",
      variants: makeVariants(["Đen", "Nâu Espresso"], [40, 41, 42, 43], [5, 7, 6, 4]),
    },

    // CAT-04: Giày Loafer nam (5)
    {
      code: "SP016",
      name: "Milano Loafer",
      categoryCode: "CAT-04",
      price: 2_950_000,
      imageUrl: "/images/products/sp016-milano-loafer.jpg",
      description:
        "Giày Loafer da bê nâu espresso đánh patina thủ công, điểm nhấn khóa vàng sang trọng đặc trưng nhà PLATD.",
      variants: makeVariants(
        ["Nâu Espresso", "Đen"],
        [39, 40, 41, 42, 43],
        [7, 10, 12, 9, 6]
      ),
    },
    {
      code: "SP017",
      name: "Firenze Penny Loafer",
      categoryCode: "CAT-04",
      price: 2_650_000,
      imageUrl: "/images/products/sp017-firenze-penny.jpg",
      description:
        "Penny Loafer cổ điển da bóng màu nâu ấm, đường khâu tay moccasin mềm dẻo ôm chân hoàn hảo.",
      variants: makeVariants(
        ["Nâu", "Nâu Espresso"],
        [40, 41, 42, 43, 44],
        [6, 9, 8, 7, 4]
      ),
    },
    {
      code: "SP018",
      name: "Como Tassel Loafer",
      categoryCode: "CAT-04",
      price: 2_790_000,
      imageUrl: "/images/products/sp018-como-tassel.jpg",
      description:
        "Tassel Loafer chuông tua da thủ công, phom dáng thanh thoát dành cho phong cách smart-casual lịch thiệp.",
      variants: makeVariants(["Nâu Espresso", "Đen"], [39, 40, 41, 42], [8, 10, 7, 5]),
    },
    {
      code: "SP019",
      name: "Siena Suede Loafer",
      categoryCode: "CAT-04",
      price: 2_350_000,
      imageUrl: "/images/products/sp019-siena-suede.jpg",
      description:
        "Loafer da lộn màu kem thanh lịch, đế cao su êm nhẹ mang lại cảm giác thoải mái suốt ngày dài.",
      variants: makeVariants(["Kem", "Nâu"], [40, 41, 42, 43], [6, 8, 7, 5]),
    },
    {
      code: "SP020",
      name: "Torino Driving Loafer",
      categoryCode: "CAT-04",
      price: 2_150_000,
      imageUrl: "/images/products/sp020-torino-driving.jpg",
      description:
        "Driving Loafer da bê mềm với đế hạt chống trượt linh hoạt, hoàn hảo cho những chuyến đi cuối tuần.",
      // Hết hàng toàn bộ để kiểm thử nhãn "Hết hàng" (BR-PRD-10 & BR-PRD-11)
      variants: makeVariants(["Đen", "Nâu"], [40, 41, 42], [0, 0, 0]),
    },
  ];

  let skuCounter = 1;
  const seededProducts: Record<string, { id: string; variants: { id: string; color: string; size: number }[] }> = {};

  for (const p of productDefs) {
    const existing = await prisma.product.findUnique({
      where: { code: p.code },
      include: { variants: true },
    });

    if (existing) {
      seededProducts[p.code] = {
        id: existing.id,
        variants: existing.variants.map((v) => ({
          id: v.id,
          color: v.color,
          size: v.size,
        })),
      };
      skuCounter += existing.variants.length;
      continue;
    }

    const created = await prisma.product.create({
      data: {
        code: p.code,
        name: p.name,
        normalizedName: normalize(p.name),
        categoryId: categories[p.categoryCode],
        description: p.description,
        price: p.price,
        imageUrl: p.imageUrl,
        status: "ACTIVE",
        variants: {
          create: p.variants.map((v) => {
            const sku = `SKU${String(skuCounter++).padStart(3, "0")}`;
            return {
              sku,
              color: v.color,
              size: v.size,
              stock: v.stock,
            };
          }),
        },
      },
      include: { variants: true },
    });

    seededProducts[p.code] = {
      id: created.id,
      variants: created.variants.map((v) => ({
        id: v.id,
        color: v.color,
        size: v.size,
      })),
    };
  }

  // 4. Coupons (MOD-04)
  const startActive = getVietnamDateString(-30);
  const endActive = getVietnamDateString(180);
  const expiredStart = getVietnamDateString(-60);
  const expiredEnd = getVietnamDateString(-5);
  const futureStart = getVietnamDateString(10);
  const futureEnd = getVietnamDateString(60);

  const couponDefs = [
    {
      code: "WELCOME10",
      discountPercent: 10,
      minOrderValue: 500_000,
      startDate: startActive,
      endDate: endActive,
      maxUsage: 100,
      status: "ACTIVE",
    },
    {
      code: "LUXURY20",
      discountPercent: 20,
      minOrderValue: 2_000_000,
      startDate: startActive,
      endDate: endActive,
      maxUsage: 50,
      status: "ACTIVE",
    },
    {
      code: "VIP30",
      discountPercent: 30,
      minOrderValue: 3_000_000,
      startDate: startActive,
      endDate: endActive,
      maxUsage: 10,
      status: "ACTIVE",
    },
    {
      code: "EXPIRED10",
      discountPercent: 10,
      minOrderValue: 500_000,
      startDate: expiredStart,
      endDate: expiredEnd,
      maxUsage: 50,
      status: "ACTIVE",
    },
    {
      code: "UPCOMING15",
      discountPercent: 15,
      minOrderValue: 1_000_000,
      startDate: futureStart,
      endDate: futureEnd,
      maxUsage: 50,
      status: "ACTIVE",
    },
    {
      code: "DISABLED20",
      discountPercent: 20,
      minOrderValue: 1_000_000,
      startDate: startActive,
      endDate: endActive,
      maxUsage: 50,
      status: "DISABLED",
    },
  ];

  for (const c of couponDefs) {
    await prisma.promotion.upsert({
      where: { code: c.code },
      update: {},
      create: c,
    });
  }

  // 5. Seed 2 realistic sample orders for customer2 (so Revenue & Order pages have immediate data, while customer1 starts completely clean!)
  const existingOrdersCount = await prisma.order.count();
  if (existingOrdersCount === 0) {
    const todayVN = getVietnamDateString(0);
    const milano = seededProducts["SP016"];
    const carlo = seededProducts["SP011"];

    if (milano && milano.variants[0]) {
      const v = milano.variants[0];
      const now = new Date();
      await prisma.order.create({
        data: {
          orderCode: "DH001",
          userId: customer2.id,
          recipientName: customer2.fullName,
          recipientPhone: customer2.phone,
          recipientAddress: customer2.address ?? "45 Lý Tự Trọng, Quận 1, TP. Hồ Chí Minh",
          subtotal: 2_950_000,
          discountAmount: 0,
          totalAmount: 2_950_000,
          paymentMethod: "QR",
          status: "DELIVERED",
          deliveredAt: now,
          deliveredDateVN: todayVN,
          items: {
            create: {
              productId: milano.id,
              variantId: v.id,
              productName: "Milano Loafer",
              productImage: "/images/products/sp016-milano-loafer.jpg",
              color: v.color,
              size: v.size,
              unitPrice: 2_950_000,
              quantity: 1,
              lineTotal: 2_950_000,
            },
          },
          payment: {
            create: {
              method: "QR",
              amount: 2_950_000,
              status: "PAID",
              paidAt: now,
            },
          },
          statusHistories: {
            create: [
              {
                fromStatus: null,
                toStatus: "PENDING",
                changedById: customer2.id,
                changedByRole: "CUSTOMER",
                changedByName: customer2.fullName,
                note: "Khách hàng đặt hàng thanh toán QR mô phỏng.",
              },
              {
                fromStatus: "PENDING",
                toStatus: "CONFIRMED",
                changedById: admin.id,
                changedByRole: "ADMIN",
                changedByName: admin.fullName,
                note: "Quản trị viên xác nhận đơn hàng.",
              },
              {
                fromStatus: "CONFIRMED",
                toStatus: "SHIPPING",
                changedById: admin.id,
                changedByRole: "ADMIN",
                changedByName: admin.fullName,
                note: "Quản trị viên chuyển đơn hàng sang đang giao.",
              },
              {
                fromStatus: "SHIPPING",
                toStatus: "DELIVERED",
                changedById: customer2.id,
                changedByRole: "CUSTOMER",
                changedByName: customer2.fullName,
                note: "Khách hàng xác nhận đã nhận được hàng.",
              },
            ],
          },
        },
      });
    }

    if (carlo && carlo.variants[0]) {
      const v = carlo.variants[0];
      await prisma.order.create({
        data: {
          orderCode: "DH002",
          userId: customer2.id,
          recipientName: customer2.fullName,
          recipientPhone: customer2.phone,
          recipientAddress: customer2.address ?? "45 Lý Tự Trọng, Quận 1, TP. Hồ Chí Minh",
          subtotal: 2_000_000,
          discountAmount: 0,
          totalAmount: 2_000_000,
          paymentMethod: "COD",
          status: "PENDING",
          items: {
            create: {
              productId: carlo.id,
              variantId: v.id,
              productName: "Carlo",
              productImage: "/images/products/sp011-carlo.jpg",
              color: v.color,
              size: v.size,
              unitPrice: 2_000_000,
              quantity: 1,
              lineTotal: 2_000_000,
            },
          },
          payment: {
            create: {
              method: "COD",
              amount: 2_000_000,
              status: "UNPAID",
            },
          },
          statusHistories: {
            create: {
              fromStatus: null,
              toStatus: "PENDING",
              changedById: customer2.id,
              changedByRole: "CUSTOMER",
              changedByName: customer2.fullName,
              note: "Khách hàng đặt hàng thanh toán COD.",
            },
          },
        },
      });
    }
  }

  console.log("Khởi tạo dữ liệu mẫu PLATD hoàn tất!");
  console.log("  Admin: admin@platd.vn / Admin@1234");
  console.log("  Customer 1: khachhang@platd.vn / Customer@123");
  console.log("  Customer 2: khachhang2@platd.vn / Customer@123");
  console.log("  Locked Customer: locked@platd.vn / Customer@123");
  void customer1;
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
