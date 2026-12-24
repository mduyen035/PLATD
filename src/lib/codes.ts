import type { Prisma, PrismaClient } from "@prisma/client";

type DbClient = PrismaClient | Prisma.TransactionClient;

function extractMaxNum(codes: string[], prefix: string): number {
  let max = 0;
  for (const code of codes) {
    if (code.startsWith(prefix)) {
      const num = parseInt(code.slice(prefix.length), 10);
      if (!Number.isNaN(num) && num > max) max = num;
    }
  }
  return max;
}

export async function generateNextCategoryCode(db: DbClient): Promise<string> {
  const rows = await db.category.findMany({ select: { code: true } });
  const next = extractMaxNum(rows.map((r) => r.code), "CAT-") + 1;
  return `CAT-${String(next).padStart(2, "0")}`;
}

export async function generateNextProductCode(db: DbClient): Promise<string> {
  const rows = await db.product.findMany({ select: { code: true } });
  const next = extractMaxNum(rows.map((r) => r.code), "SP") + 1;
  return `SP${String(next).padStart(3, "0")}`;
}

export async function generateNextSkuCode(db: DbClient): Promise<string> {
  const rows = await db.productVariant.findMany({ select: { sku: true } });
  const next = extractMaxNum(rows.map((r) => r.sku), "SKU") + 1;
  return `SKU${String(next).padStart(3, "0")}`;
}

export async function generateNextOrderCode(db: DbClient): Promise<string> {
  const rows = await db.order.findMany({ select: { orderCode: true } });
  const next = extractMaxNum(rows.map((r) => r.orderCode), "DH") + 1;
  return `DH${String(next).padStart(3, "0")}`;
}

export async function generateNextReturnCode(db: DbClient): Promise<string> {
  const rows = await db.returnRequest.findMany({ select: { requestCode: true } });
  const next = extractMaxNum(rows.map((r) => r.requestCode), "RT") + 1;
  return `RT${String(next).padStart(3, "0")}`;
}
