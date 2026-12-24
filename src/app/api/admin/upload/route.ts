import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { put } from "@vercel/blob";
import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

export async function POST(request: NextRequest) {
  const auth = await requireRole("ADMIN");
  if (auth.error) return auth.error;

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Vui lòng chọn tệp hình ảnh hợp lệ." },
        { status: 400 }
      );
    }

    const ext = ALLOWED_TYPES[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: "Chỉ hỗ trợ định dạng ảnh JPG, PNG hoặc WebP." },
        { status: 400 }
      );
    }

    if (file.size > MAX_SIZE_BYTES) {
      return NextResponse.json(
        { error: "Kích thước ảnh tối đa là 5MB." },
        { status: 400 }
      );
    }

    const filename = `product-${Date.now()}-${crypto.randomBytes(4).toString("hex")}${ext}`;

    // Trên Vercel (có BLOB_READ_WRITE_TOKEN): lưu vào Vercel Blob (public)
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const blob = await put(`uploads/${filename}`, file, {
        access: "public",
      });
      return NextResponse.json({
        message: "Tải ảnh lên thành công.",
        imageUrl: blob.url,
      });
    }

    // Môi trường local: lưu vào public/images/uploads/
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const uploadsDir = path.join(process.cwd(), "public", "images", "uploads");
    await fs.mkdir(uploadsDir, { recursive: true });

    await fs.writeFile(path.join(uploadsDir, filename), buffer);

    return NextResponse.json({
      message: "Tải ảnh lên thành công.",
      imageUrl: `/images/uploads/${filename}`,
    });
  } catch {
    return NextResponse.json(
      { error: "Không thể tải hình ảnh lên." },
      { status: 500 }
    );
  }
}
