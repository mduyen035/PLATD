# PLATD — Premium Footwear E-Commerce System

Website thương mại điện tử kinh doanh giày dép thời trang cao cấp **PLATD**, xây dựng theo đúng Đặc tả Phạm vi và Quy tắc Nghiệp vụ Dự án (Phiên bản 1.0 — 6 nghiệp vụ chính, 3 đối tượng sử dụng, 13 bảng CSDL cốt lõi).

## 1. Công nghệ sử dụng

- **Frontend & Backend:** Next.js 15 (App Router), React 19, TypeScript
- **Giao diện:** Tailwind CSS (phong cách *Quiet Luxury & Modern Elegance* với bảng màu Dark Chocolate, Champagne, Ivory; Responsive 390×844 & 1366×768)
- **Cơ sở dữ liệu:** PostgreSQL (Prisma Postgres trên Vercel Marketplace) + Prisma ORM — 13 bảng nghiệp vụ + bảng kỹ thuật `Sessions`
- **Lưu trữ ảnh tải lên:** Vercel Blob (`@vercel/blob`) trên Production (tự động fallback về `public/images/uploads/` khi chạy local)
- **Bảo mật:** Băm mật khẩu bằng `bcryptjs`, phiên đăng nhập lưu phía máy chủ qua `HttpOnly` cookie, kiểm tra phân quyền Backend (401/403) và Transaction nguyên tử cho đặt hàng / hủy đơn / duyệt trả hàng.

## 2. Hướng dẫn cài đặt & khởi chạy

### Yêu cầu môi trường
- Node.js >= 20
- npm

### Các bước cài đặt
```bash
# 1. Tạo tệp biến môi trường .env
cp .env.example .env

# 2. Cài đặt thư viện
npm install

# 3. Sinh Prisma Client và đồng bộ 13 bảng CSDL SQLite
npx prisma generate
npm run db:push

# 4. Khởi tạo dữ liệu mẫu (4 danh mục, 20 mẫu giày, Coupon & tài khoản demo)
npm run db:seed

# 5. Khởi chạy môi trường phát triển
npm run dev
```

Mở trình duyệt tại: **http://localhost:3000**

### Làm mới lại toàn bộ dữ liệu mẫu (khi chạy lại kịch bản kiểm thử)
```bash
npm run db:reset
```

## 3. Tài khoản demo kiểm thử

| Vai trò | Email | Số điện thoại | Mật khẩu | Trạng thái |
|---|---|---|---|---|
| **Admin** | `admin@platd.vn` | `0900000001` | `Admin@1234` | Hoạt động |
| **Customer 1** | `khachhang@platd.vn` | `0901234567` | `Customer@123` | Hoạt động (sẵn sàng chạy kịch bản E2E) |
| **Customer 2** | `khachhang2@platd.vn` | `0909876543` | `Customer@123` | Hoạt động (có sẵn đơn mẫu) |
| **Customer bị khóa** | `locked@platd.vn` | `0908888888` | `Customer@123` | Bị khóa (test `BR-AUTH-08`) |

## 4. Dữ liệu mẫu phục vụ kiểm thử (Seed Data)

- **4 danh mục chính thức:**
  - `CAT-01`: Giày cao gót nữ (5 mẫu — gồm `SP001 Aurora` giá 1.500.000đ, biến thể Đen size 36/37/38 tồn 5/10/0 và Kem size 36/37/38 tồn 8/12/4)
  - `CAT-02`: Sandal nữ (5 mẫu)
  - `CAT-03`: Giày tây nam (5 mẫu — gồm `SP011 Carlo` giá 2.000.000đ)
  - `CAT-04`: Giày Loafer nam (5 mẫu — gồm `SP016 Milano Loafer` giá 2.950.000đ và `SP020 Torino Driving Loafer` tồn kho 0 để kiểm thử nhãn **Hết hàng**)
- **6 màu sắc cố định:** `Đen`, `Kem`, `Nâu`, `Nâu Espresso`, `Trắng Ngà`, `Champagne`.
- **Mã giảm giá mẫu (Coupon):**
  - `WELCOME10`: Giảm 10%, đơn tối thiểu 500.000đ, 100 lượt (Hoạt động)
  - `LUXURY20`: Giảm 20%, đơn tối thiểu 2.000.000đ, 50 lượt (Hoạt động — dùng cho Kịch bản E2E chuẩn với 2 đôi `Aurora` = 3.000.000đ → giảm 600.000đ → thanh toán 2.400.000đ)
  - `VIP30`: Giảm 30%, đơn tối thiểu 3.000.000đ, 10 lượt (Hoạt động)
  - `EXPIRED10`: Mã đã hết hạn (test bước 5)
  - `UPCOMING15`: Mã chưa đến ngày sử dụng (test bước 4)
  - `DISABLED20`: Mã đã bị vô hiệu hóa (test bước 3)

## 5. Sáu nghiệp vụ chính đã triển khai

1. **MOD-01 — Quản lý tài khoản và phân quyền:** Đăng ký, đăng nhập (email/SĐT), đăng xuất, xem/cập nhật hồ sơ (chỉ họ tên & địa chỉ), Admin tìm kiếm/xem lịch sử/khóa/mở khóa khách hàng (khóa thu hồi phiên ngay lập tức).
2. **MOD-02 — Quản lý sản phẩm, tồn kho và tìm kiếm:** CRUD danh mục, CRUD sản phẩm (upload file ảnh hoặc nhập URL), ngừng bán/mở bán lại, quản lý biến thể (màu, size 35–44, tồn kho 0–1.000), tìm kiếm tên (không phân biệt hoa thường, có phân biệt dấu tiếng Việt) và lọc kết hợp AND (danh mục, khoảng giá, size còn hàng).
3. **MOD-03 — Quản lý giỏ hàng:** Lưu CSDL theo từng Customer, bắt buộc chọn màu & size, tối đa 20 dòng biến thể khác nhau, kiểm tra tồn kho / sản phẩm ngừng bán / thay đổi giá, thanh toán toàn bộ giỏ.
4. **MOD-04 — Đặt hàng, khuyến mãi và thanh toán:** Kiểm tra Coupon theo đúng thứ tự 9 bước, làm tròn half-up đến đồng gần nhất, thanh toán COD & QR mô phỏng (hủy QR không tạo đơn/không trừ kho/không trừ Coupon), giao dịch nguyên tử (Database Transaction) và chống đặt trùng (Idempotency Key).
5. **MOD-05 — Quản lý vòng đời đơn hàng và trả hàng:** Đúng 6 trạng thái đơn (`PENDING` → `CONFIRMED` → `SHIPPING` → `DELIVERED`, `CANCELLED`, `RETURNED`), 4 trạng thái thanh toán (`UNPAID`, `PAID`, `CANCELLED`, `REFUNDED`), lưu lịch sử chuyển trạng thái (`OrderStatusHistories`), hủy đơn hoàn kho & hoàn lượt Coupon, khách tự xác nhận nhận hàng, yêu cầu trả toàn bộ đơn trong 3 ngày lịch (UTC+7), duyệt trả hàng hoàn kho & hoàn tiền mô phỏng (không hoàn lượt Coupon).
6. **MOD-06 — Thống kê doanh thu:** Mặc định tháng hiện tại, lọc theo khoảng ngày nhận hàng (bao gồm cả hai đầu), chỉ tính đơn `DELIVERED` + `PAID` theo tổng thanh toán sau giảm giá, đối soát chi tiết từng đơn.

## 6. Cấu trúc 13 bảng CSDL cốt lõi (`prisma/schema.prisma`)

`Users`, `Categories`, `Products`, `ProductVariants`, `Carts`, `CartItems`, `Promotions`, `PromotionUsages`, `Orders`, `OrderItems`, `OrderStatusHistories`, `Payments`, `ReturnRequests` (+ bảng kỹ thuật `Sessions`).
