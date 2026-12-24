"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { AdminLayout } from "@/components/AdminLayout";
import { useToast } from "@/components/ToastContext";

interface CategoryRow {
  id: string;
  code: string;
  name: string;
  _count: { products: number };
}

export default function AdminCategoriesPage() {
  const { showToast } = useToast();
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/admin/categories", { cache: "no-store" });
    if (res.ok) {
      const d = await res.json();
      setCategories(d.categories ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? "Không thể thêm danh mục.", "error");
        return;
      }
      setNewName("");
      showToast(data.message, "success");
      await load();
    } finally {
      setBusy(false);
    }
  };

  const handleUpdate = async (id: string) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/categories/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editName }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? "Không thể cập nhật danh mục.", "error");
        return;
      }
      setEditingId(null);
      showToast(data.message, "success");
      await load();
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (cat: CategoryRow) => {
    if (!window.confirm(`Xác nhận xóa danh mục "${cat.name}"?`)) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/categories/${cat.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? "Không thể xóa danh mục.", "error");
        return;
      }
      showToast(data.message, "success");
      await load();
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminLayout>
      <h1 className="font-serif text-3xl font-medium text-chocolate-dark">
        Quản lý danh mục sản phẩm
      </h1>
      <p className="mt-1 text-sm text-chocolate/65">
        Tên danh mục dài 2–50 ký tự, không trùng lặp. Không thể xóa danh mục đang chứa
        sản phẩm.
      </p>

      {/* Add Category Form */}
      <form
        onSubmit={handleCreate}
        className="card-luxury mt-6 flex flex-col gap-3 p-5 sm:flex-row"
      >
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Nhập tên danh mục mới (2–50 ký tự)..."
          className="input-luxury flex-1"
        />
        <button type="submit" disabled={busy} className="btn-primary shrink-0">
          <Plus className="h-4 w-4" />
          Thêm danh mục
        </button>
      </form>

      {/* Categories Table */}
      <div className="card-luxury mt-6 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-ivory-warm/70 text-xs uppercase text-chocolate/70">
              <tr>
                <th className="px-6 py-3">Mã</th>
                <th className="px-6 py-3">Tên danh mục</th>
                <th className="px-6 py-3">Số sản phẩm</th>
                <th className="px-6 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-chocolate/10">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-chocolate/60">
                    Đang tải...
                  </td>
                </tr>
              ) : (
                categories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-ivory/60">
                    <td className="px-6 py-3.5 font-mono text-xs text-chocolate/75">
                      {cat.code}
                    </td>
                    <td className="px-6 py-3.5 font-medium text-chocolate-dark">
                      {editingId === cat.id ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="input-luxury max-w-xs py-1.5"
                          />
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleUpdate(cat.id)}
                            className="btn-primary px-3 py-1.5 text-xs"
                          >
                            Lưu
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="btn-secondary px-3 py-1.5 text-xs"
                          >
                            Hủy
                          </button>
                        </div>
                      ) : (
                        cat.name
                      )}
                    </td>
                    <td className="px-6 py-3.5">{cat._count.products}</td>
                    <td className="px-6 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(cat.id);
                            setEditName(cat.name);
                          }}
                          className="rounded-lg border border-chocolate/15 p-1.5 text-chocolate hover:bg-ivory-warm"
                          title="Chỉnh sửa"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDelete(cat)}
                          className="rounded-lg border border-red-200 p-1.5 text-red-700 hover:bg-red-50"
                          title="Xóa danh mục"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}
