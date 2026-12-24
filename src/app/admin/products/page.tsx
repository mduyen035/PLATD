"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Layers,
  Pencil,
  Plus,
  Power,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { AdminLayout } from "@/components/AdminLayout";
import { SimpleStatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/components/ToastContext";
import { ALL_SIZES, PREDEFINED_COLORS } from "@/lib/constants";
import { formatVND } from "@/lib/format";

interface CategoryOption {
  id: string;
  code: string;
  name: string;
}

interface VariantRow {
  id: string;
  sku: string;
  color: string;
  size: number;
  stock: number;
}

interface ProductRow {
  id: string;
  code: string;
  name: string;
  description: string | null;
  price: number;
  imageUrl: string;
  status: "ACTIVE" | "DISCONTINUED";
  categoryId: string;
  category: CategoryOption;
  variants: VariantRow[];
}

export default function AdminProductsPage() {
  const { showToast } = useToast();
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [q, setQ] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);

  // Create/Edit Product Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ProductRow | null>(null);
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [price, setPrice] = useState("1500000");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("/images/products/sp001-aurora.jpg");
  const [status, setStatus] = useState<"ACTIVE" | "DISCONTINUED">("ACTIVE");
  const [initialVariants, setInitialVariants] = useState<
    { color: string; size: string; stock: string }[]
  >([{ color: "Đen", size: "37", stock: "10" }]);
  const [uploading, setUploading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Variant Manager Modal
  const [variantModalProduct, setVariantModalProduct] = useState<ProductRow | null>(
    null
  );
  const [newColor, setNewColor] = useState<string>(PREDEFINED_COLORS[0]);
  const [newSize, setNewSize] = useState<string>("37");
  const [newStock, setNewStock] = useState<string>("10");
  const [stockEdits, setStockEdits] = useState<Record<string, string>>({});
  const [variantError, setVariantError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    const qs = new URLSearchParams();
    if (q.trim()) qs.set("q", q.trim());
    if (categoryFilter) qs.set("categoryId", categoryFilter);
    if (statusFilter) qs.set("status", statusFilter);

    const [prodRes, catRes] = await Promise.all([
      fetch(`/api/admin/products?${qs.toString()}`, { cache: "no-store" }),
      fetch("/api/admin/categories", { cache: "no-store" }),
    ]);

    if (prodRes.ok) {
      const pd = await prodRes.json();
      const list: ProductRow[] = pd.products ?? [];
      setProducts(list);
      setVariantModalProduct((prev) =>
        prev ? list.find((p) => p.id === prev.id) ?? null : null
      );
    }
    if (catRes.ok) {
      const cd = await catRes.json();
      setCategories(cd.categories ?? []);
    }
    setLoading(false);
  }, [q, categoryFilter, statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreateModal = () => {
    setEditing(null);
    setName("");
    setCategoryId(categories[0]?.id ?? "");
    setPrice("1500000");
    setDescription("");
    setImageUrl("");
    setStatus("ACTIVE");
    setInitialVariants([{ color: "Đen", size: "37", stock: "10" }]);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (p: ProductRow) => {
    setEditing(p);
    setName(p.name);
    setCategoryId(p.categoryId);
    setPrice(String(p.price));
    setDescription(p.description ?? "");
    setImageUrl(p.imageUrl);
    setStatus(p.status);
    setFormError(null);
    setModalOpen(true);
  };

  const openVariantModal = (p: ProductRow) => {
    setVariantModalProduct(p);
    const edits: Record<string, string> = {};
    for (const v of p.variants) edits[v.id] = String(v.stock);
    setStockEdits(edits);
    setVariantError(null);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setFormError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error ?? "Không thể tải ảnh lên.");
        return;
      }
      setImageUrl(data.imageUrl);
      showToast("Tải ảnh đại diện thành công.", "success");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setBusy(true);
    try {
      const url = editing
        ? `/api/admin/products/${editing.id}`
        : "/api/admin/products";
      const method = editing ? "PUT" : "POST";

      const payload = editing
        ? { name, categoryId, price, description, imageUrl, status }
        : {
            name,
            categoryId,
            price,
            description,
            imageUrl,
            status,
            variants: initialVariants,
          };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error ?? "Không thể lưu sản phẩm.");
        return;
      }
      setModalOpen(false);
      showToast(data.message, "success");
      await loadData();
    } finally {
      setBusy(false);
    }
  };

  const handleToggleProductStatus = async (p: ProductRow) => {
    const nextStatus = p.status === "ACTIVE" ? "DISCONTINUED" : "ACTIVE";
    const res = await fetch(`/api/admin/products/${p.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ toggleStatusOnly: true, status: nextStatus }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error ?? "Không thể thay đổi trạng thái.", "error");
      return;
    }
    showToast(data.message, "success");
    await loadData();
  };

  const handleDeleteProduct = async (p: ProductRow) => {
    if (!window.confirm(`Xác nhận xóa vĩnh viễn sản phẩm "${p.name}"?`)) return;
    const res = await fetch(`/api/admin/products/${p.id}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error ?? "Không thể xóa sản phẩm.", "error");
      return;
    }
    showToast(data.message, "success");
    await loadData();
  };

  const handleAddVariant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!variantModalProduct) return;
    setVariantError(null);
    const res = await fetch(
      `/api/admin/products/${variantModalProduct.id}/variants`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          color: newColor,
          size: newSize,
          stock: newStock,
        }),
      }
    );
    const data = await res.json();
    if (!res.ok) {
      setVariantError(data.error ?? "Không thể thêm biến thể.");
      return;
    }
    showToast(data.message, "success");
    setStockEdits((prev) => ({
      ...prev,
      [data.variant.id]: String(data.variant.stock),
    }));
    await loadData();
  };

  const handleUpdateVariantStock = async (variantId: string) => {
    setVariantError(null);
    const res = await fetch(`/api/admin/variants/${variantId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stock: stockEdits[variantId] }),
    });
    const data = await res.json();
    if (!res.ok) {
      setVariantError(data.error ?? "Không thể cập nhật tồn kho.");
      return;
    }
    showToast("Cập nhật tồn kho thành công.", "success");
    await loadData();
  };

  const handleDeleteVariant = async (v: VariantRow) => {
    if (!window.confirm(`Xóa biến thể ${v.color} / Size ${v.size} (${v.sku})?`)) return;
    setVariantError(null);
    const res = await fetch(`/api/admin/variants/${v.id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      setVariantError(data.error ?? "Không thể xóa biến thể.");
      return;
    }
    showToast("Xóa biến thể thành công.", "success");
    await loadData();
  };

  return (
    <AdminLayout>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-medium text-chocolate-dark">
            Quản lý sản phẩm &amp; Tồn kho
          </h1>
          <p className="mt-1 text-sm text-chocolate/65">
            Giá bán 10.000đ–5.000.000đ. Biến thể dùng màu từ danh sách cố định, size
            35–44, tồn kho thủ công 0–1.000.
          </p>
        </div>
        <button type="button" onClick={openCreateModal} className="btn-primary">
          <Plus className="h-4 w-4" />
          Thêm sản phẩm
        </button>
      </div>

      {/* Filters */}
      <div className="card-luxury mt-6 grid grid-cols-1 gap-3 p-4 sm:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-chocolate/40" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm theo tên hoặc mã SP..."
            className="input-luxury pl-9"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="input-luxury"
        >
          <option value="">Tất cả danh mục</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input-luxury"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="ACTIVE">Đang bán</option>
          <option value="DISCONTINUED">Ngừng bán</option>
        </select>
      </div>

      {/* Products Table */}
      <div className="card-luxury mt-6 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-ivory-warm/70 text-xs uppercase text-chocolate/70">
              <tr>
                <th className="px-5 py-3">Sản phẩm</th>
                <th className="px-5 py-3">Danh mục</th>
                <th className="px-5 py-3">Giá bán</th>
                <th className="px-5 py-3">Biến thể / Tồn</th>
                <th className="px-5 py-3">Trạng thái</th>
                <th className="px-5 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-chocolate/10">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-chocolate/60">
                    Đang tải...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-chocolate/60">
                    Không tìm thấy sản phẩm phù hợp.
                  </td>
                </tr>
              ) : (
                products.map((p) => {
                  const totalStock = p.variants.reduce((s, v) => s + v.stock, 0);
                  return (
                    <tr key={p.id} className="hover:bg-ivory/60">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <img
                            src={p.imageUrl}
                            alt={p.name}
                            className="h-12 w-12 rounded-lg bg-ivory-warm object-cover"
                          />
                          <div>
                            <p className="font-serif font-medium text-chocolate-dark">
                              {p.name}
                            </p>
                            <p className="font-mono text-xs text-chocolate/55">
                              {p.code}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-xs">{p.category.name}</td>
                      <td className="px-5 py-3.5 font-medium text-chocolate">
                        {formatVND(p.price)}
                      </td>
                      <td className="px-5 py-3.5 text-xs">
                        <p>{p.variants.length} biến thể</p>
                        <p
                          className={
                            totalStock === 0
                              ? "font-medium text-red-700"
                              : "text-chocolate/65"
                          }
                        >
                          Tổng kho: {totalStock}
                        </p>
                      </td>
                      <td className="px-5 py-3.5">
                        <SimpleStatusBadge status={p.status} type="product" />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openVariantModal(p)}
                            className="rounded-lg border border-chocolate/15 px-2.5 py-1.5 text-xs font-medium text-chocolate hover:bg-ivory-warm"
                            title="Quản lý biến thể & tồn kho"
                          >
                            <Layers className="inline h-3.5 w-3.5 mr-1" />
                            Kho
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(p)}
                            className="rounded-lg border border-chocolate/15 p-1.5 text-chocolate hover:bg-ivory-warm"
                            title="Sửa sản phẩm"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleProductStatus(p)}
                            className="rounded-lg border border-chocolate/15 p-1.5 text-chocolate hover:bg-ivory-warm"
                            title={
                              p.status === "ACTIVE" ? "Ngừng bán" : "Mở bán lại"
                            }
                          >
                            <Power className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(p)}
                            className="rounded-lg border border-red-200 p-1.5 text-red-700 hover:bg-red-50"
                            title="Xóa sản phẩm"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create/Edit Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl font-medium text-chocolate-dark">
                {editing ? `Chỉnh sửa ${editing.name}` : "Thêm sản phẩm mới"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-chocolate/50 hover:bg-ivory-warm"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-chocolate-dark">
                    Tên sản phẩm (3–100 ký tự) *
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="input-luxury"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-chocolate-dark">
                    Danh mục *
                  </label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="input-luxury"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-chocolate-dark">
                    Giá bán (10.000đ – 5.000.000đ) *
                  </label>
                  <input
                    type="number"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="input-luxury"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-chocolate-dark">
                    Trạng thái *
                  </label>
                  <select
                    value={status}
                    onChange={(e) =>
                      setStatus(e.target.value as "ACTIVE" | "DISCONTINUED")
                    }
                    className="input-luxury"
                  >
                    <option value="ACTIVE">Đang bán</option>
                    <option value="DISCONTINUED">Ngừng bán</option>
                  </select>
                </div>

                {/* Image Upload OR URL (user A3 choice) */}
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-chocolate-dark">
                    Hình ảnh đại diện (Tải file lên hoặc nhập URL) *
                  </label>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                      placeholder="/images/products/... hoặc https://..."
                      className="input-luxury flex-1"
                    />
                    <label className="btn-secondary shrink-0 cursor-pointer">
                      <Upload className="h-4 w-4" />
                      {uploading ? "Đang tải..." : "Tải ảnh lên"}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                  {imageUrl && (
                    <img
                      src={imageUrl}
                      alt="Xem trước"
                      className="mt-2 h-20 w-20 rounded-lg border border-chocolate/15 object-cover"
                    />
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-chocolate-dark">
                    Mô tả (tối đa 1.000 ký tự)
                  </label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="input-luxury"
                  />
                </div>
              </div>

              {/* Initial variants when creating a new product */}
              {!editing && (
                <div className="rounded-xl border border-chocolate/10 bg-ivory-warm/50 p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-chocolate-dark">
                      Biến thể ban đầu (ít nhất 1 biến thể nếu Đang bán)
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        setInitialVariants((prev) => [
                          ...prev,
                          { color: PREDEFINED_COLORS[0], size: "38", stock: "5" },
                        ])
                      }
                      className="text-xs font-medium text-chocolate underline"
                    >
                      + Thêm dòng biến thể
                    </button>
                  </div>

                  <div className="mt-3 space-y-2">
                    {initialVariants.map((v, idx) => (
                      <div key={idx} className="grid grid-cols-12 gap-2">
                        <select
                          value={v.color}
                          onChange={(e) => {
                            const next = [...initialVariants];
                            next[idx] = { ...next[idx], color: e.target.value };
                            setInitialVariants(next);
                          }}
                          className="input-luxury col-span-5 py-1.5 text-xs"
                        >
                          {PREDEFINED_COLORS.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                        <select
                          value={v.size}
                          onChange={(e) => {
                            const next = [...initialVariants];
                            next[idx] = { ...next[idx], size: e.target.value };
                            setInitialVariants(next);
                          }}
                          className="input-luxury col-span-3 py-1.5 text-xs"
                        >
                          {ALL_SIZES.map((s) => (
                            <option key={s} value={String(s)}>
                              Size {s}
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          min={0}
                          max={1000}
                          value={v.stock}
                          onChange={(e) => {
                            const next = [...initialVariants];
                            next[idx] = { ...next[idx], stock: e.target.value };
                            setInitialVariants(next);
                          }}
                          placeholder="Tồn kho"
                          className="input-luxury col-span-3 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setInitialVariants((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          className="col-span-1 flex items-center justify-center rounded-lg text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {formError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-800"
                >
                  {formError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn-secondary"
                >
                  Hủy
                </button>
                <button type="submit" disabled={busy} className="btn-primary">
                  {busy ? "Đang lưu..." : "Lưu sản phẩm"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Variant & Stock Manager Modal */}
      {variantModalProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="font-serif text-2xl font-medium text-chocolate-dark">
                  Biến thể &amp; Tồn kho — {variantModalProduct.name}
                </h2>
                <p className="text-xs text-chocolate/65">
                  Đơn giá chung: {formatVND(variantModalProduct.price)} • Nhập kho thủ
                  công từ 0 đến 1.000
                </p>
              </div>
              <button
                type="button"
                onClick={() => setVariantModalProduct(null)}
                className="rounded-lg p-1 text-chocolate/50 hover:bg-ivory-warm"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Add Variant Form */}
            <form
              onSubmit={handleAddVariant}
              className="mt-4 grid grid-cols-1 gap-2 rounded-xl bg-ivory-warm/70 p-4 sm:grid-cols-12"
            >
              <select
                value={newColor}
                onChange={(e) => setNewColor(e.target.value)}
                className="input-luxury py-2 text-xs sm:col-span-4"
              >
                {PREDEFINED_COLORS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={newSize}
                onChange={(e) => setNewSize(e.target.value)}
                className="input-luxury py-2 text-xs sm:col-span-3"
              >
                {ALL_SIZES.map((s) => (
                  <option key={s} value={String(s)}>
                    Size {s}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={0}
                max={1000}
                value={newStock}
                onChange={(e) => setNewStock(e.target.value)}
                placeholder="Tồn kho"
                className="input-luxury py-2 text-xs sm:col-span-2"
              />
              <button type="submit" className="btn-primary py-2 text-xs sm:col-span-3">
                + Thêm biến thể
              </button>
            </form>

            {variantError && (
              <div
                role="alert"
                className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-800"
              >
                {variantError}
              </div>
            )}

            <div className="mt-4 overflow-x-auto rounded-xl border border-chocolate/10">
              <table className="w-full text-left text-sm">
                <thead className="bg-ivory-warm/70 text-xs uppercase text-chocolate/70">
                  <tr>
                    <th className="px-4 py-2.5">SKU</th>
                    <th className="px-4 py-2.5">Màu sắc</th>
                    <th className="px-4 py-2.5">Size</th>
                    <th className="px-4 py-2.5">Tồn kho</th>
                    <th className="px-4 py-2.5 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-chocolate/10">
                  {variantModalProduct.variants.map((v) => (
                    <tr key={v.id}>
                      <td className="px-4 py-2.5 font-mono text-xs">{v.sku}</td>
                      <td className="px-4 py-2.5">{v.color}</td>
                      <td className="px-4 py-2.5">{v.size}</td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min={0}
                            max={1000}
                            value={stockEdits[v.id] ?? String(v.stock)}
                            onChange={(e) =>
                              setStockEdits((prev) => ({
                                ...prev,
                                [v.id]: e.target.value,
                              }))
                            }
                            className="input-luxury w-24 py-1 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => handleUpdateVariantStock(v.id)}
                            className="btn-secondary px-2.5 py-1 text-xs"
                          >
                            Lưu
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteVariant(v)}
                          className="rounded-lg border border-red-200 p-1.5 text-red-700 hover:bg-red-50"
                          title="Xóa biến thể"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
