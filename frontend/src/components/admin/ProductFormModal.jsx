import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Plus, Trash2, Upload, X, ArrowUp, ArrowDown } from "lucide-react";
import { productAPI } from "../../services/api";
import { resolveImageUrl, slugify } from "../../utils/format";

export default function ProductFormModal({
  product,
  categories,
  brands,
  onClose,
  onSaved,
}) {
  const isEdit = Boolean(product);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: "",
    slug: "",
    category_id: categories[0]?.id || "",
    brand_id: brands[0]?.id || "",
    description: "",
    is_active: true,
  });

  const [images, setImages] = useState([]);
  const [newImgUrl, setNewImgUrl] = useState("");
  const [variants, setVariants] = useState([
    { id: null, sku: "", name: "4U-G5 / Đen Đỏ", price: 2500000, stock: 10, is_active: true },
  ]);

  useEffect(() => {
    if (product) {
      setForm({
        name: product.name,
        slug: product.slug,
        category_id: product.category_id,
        brand_id: product.brand_id,
        description: product.description || "",
        is_active: product.is_active,
      });
      setImages(
        (product.images || []).map((img, i) => ({
          image_url: img.image_url,
          sort_order: img.sort_order ?? i,
        }))
      );
      setVariants(
        (product.variants || []).map((v) => ({
          id: v.id,
          sku: v.sku,
          name: v.name,
          price: Number(v.price),
          stock: Number(v.stock),
          is_active: v.is_active,
        }))
      );
    } else {
      setForm({
        name: "",
        slug: "",
        category_id: categories[0]?.id || "",
        brand_id: brands[0]?.id || "",
        description: "",
        is_active: true,
      });
      setImages([]);
      setVariants([
        { id: null, sku: "", name: "4U-G5 / Tiêu chuẩn", price: 1500000, stock: 15, is_active: true },
      ]);
    }
  }, [product, categories, brands]);

  const handleUploadImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { data } = await productAPI.uploadImage(file);
      setImages((prev) => [...prev, { image_url: data.image_url, sort_order: prev.length }]);
      toast.success("Đã tải ảnh sản phẩm lên server!");
    } catch (err) {
      toast.error(err.response?.data?.detail || "Upload ảnh thất bại.");
    }
  };

  const addImageUrl = () => {
    const url = newImgUrl.trim();
    if (!url) return;
    setImages((prev) => [...prev, { image_url: url, sort_order: prev.length }]);
    setNewImgUrl("");
  };

  const moveImage = (index, dir) => {
    const target = index + dir;
    if (target < 0 || target >= images.length) return;
    const copy = [...images];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    setImages(copy.map((img, idx) => ({ ...img, sort_order: idx })));
  };

  const addVariantRow = () => {
    setVariants((prev) => [
      ...prev,
      { id: null, sku: "", name: "", price: 1000000, stock: 10, is_active: true },
    ]);
  };

  const updateVariantField = (idx, field, value) => {
    setVariants((prev) =>
      prev.map((v, i) => (i === idx ? { ...v, [field]: value } : v))
    );
  };

  const removeVariantRow = (idx) => {
    if (variants.length <= 1) {
      toast.error("Sản phẩm phải có ít nhất 1 biến thể.");
      return;
    }
    setVariants((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.category_id || !form.brand_id) {
      toast.error("Vui lòng chọn Danh mục và Thương hiệu.");
      return;
    }
    if (variants.some((v) => !v.sku.trim() || !v.name.trim() || Number(v.price) <= 0)) {
      toast.error("Vui lòng điền đầy đủ SKU, Tên biến thể và Giá > 0.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        category_id: Number(form.category_id),
        brand_id: Number(form.brand_id),
        images: images.map((img, idx) => ({ image_url: img.image_url, sort_order: idx })),
        variants: variants.map((v) => ({
          id: v.id || undefined,
          sku: v.sku.trim().toUpperCase(),
          name: v.name.trim(),
          price: Number(v.price),
          stock: Number(v.stock),
          is_active: Boolean(v.is_active),
        })),
      };

      if (isEdit) {
        await productAPI.update(product.id, payload);
        toast.success("Đã cập nhật sản phẩm, biến thể & hình ảnh!");
      } else {
        await productAPI.create(payload);
        toast.success("Đã tạo sản phẩm mới thành công!");
      }
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Lưu sản phẩm thất bại.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-navy/70 p-4 backdrop-blur-sm">
      <div className="my-6 max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-navy px-6 py-4 text-white">
          <h3 className="font-display text-2xl font-extrabold uppercase tracking-wider">
            {isEdit ? `Chỉnh sửa: ${product.name}` : "Thêm sản phẩm cầu lông mới"}
          </h3>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 p-6">
          {/* Basic info */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-bold uppercase text-slate-600">Tên sản phẩm *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) =>
                  setForm({
                    ...form,
                    name: e.target.value,
                    slug: isEdit ? form.slug : slugify(e.target.value),
                  })
                }
                placeholder="VD: Vợt Yonex Astrox 88D Pro"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase text-slate-600">Slug URL *</label>
              <input
                type="text"
                required
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase text-slate-600">Danh mục *</label>
              <select
                value={form.category_id}
                onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-bold uppercase text-slate-600">Thương hiệu *</label>
              <select
                value={form.brand_id}
                onChange={(e) => setForm({ ...form, brand_id: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm"
              >
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-bold uppercase text-slate-600">Mô tả chi tiết</label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm"
              />
            </div>
            <label className="flex items-center gap-2 text-xs font-bold text-navy">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
              />
              Đang mở bán trên cửa hàng
            </label>
          </div>

          {/* Product Images with sort_order */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-navy">
                Hình ảnh sản phẩm ({images.length}) — Sắp xếp thứ tự hiển thị
              </h4>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-navy px-3 py-1.5 text-xs font-bold text-neon hover:bg-navy-soft">
                <Upload className="h-3.5 w-3.5" /> Tải ảnh lên
                <input type="file" accept="image/*" onChange={handleUploadImage} className="hidden" />
              </label>
            </div>

            <div className="mt-3 flex gap-2">
              <input
                type="text"
                value={newImgUrl}
                onChange={(e) => setNewImgUrl(e.target.value)}
                placeholder="Hoặc dán URL hình ảnh (https://...)"
                className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
              />
              <button
                type="button"
                onClick={addImageUrl}
                className="rounded-xl border border-navy px-3.5 py-2 text-xs font-bold text-navy hover:bg-navy hover:text-neon"
              >
                Thêm URL
              </button>
            </div>

            {images.length > 0 && (
              <div className="mt-3 space-y-2">
                {images.map((img, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-2"
                  >
                    <img
                      src={resolveImageUrl(img.image_url)}
                      alt=""
                      className="h-12 w-12 rounded-lg object-cover"
                    />
                    <span className="flex-1 truncate font-mono text-xs text-slate-600">
                      #{idx + 1} — {img.image_url}
                    </span>
                    <button
                      type="button"
                      onClick={() => moveImage(idx, -1)}
                      disabled={idx === 0}
                      className="rounded p-1 hover:bg-slate-100 disabled:opacity-30"
                      title="Lên trên"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveImage(idx, 1)}
                      disabled={idx === images.length - 1}
                      className="rounded p-1 hover:bg-slate-100 disabled:opacity-30"
                      title="Xuống dưới"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setImages((prev) =>
                          prev
                            .filter((_, i) => i !== idx)
                            .map((im, i) => ({ ...im, sort_order: i }))
                        )
                      }
                      className="rounded p-1 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Product Variants */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-navy">
                Biến thể sản phẩm (SKU, Phân loại 3U/4U/Size, Giá, Tồn kho)
              </h4>
              <button
                type="button"
                onClick={addVariantRow}
                className="inline-flex items-center gap-1 rounded-lg bg-neon px-3 py-1.5 text-xs font-extrabold text-navy hover:bg-neon-dark"
              >
                <Plus className="h-3.5 w-3.5" /> Thêm biến thể
              </button>
            </div>

            <div className="mt-3 space-y-2.5">
              {variants.map((v, idx) => (
                <div
                  key={idx}
                  className="grid items-center gap-2 rounded-xl border border-slate-200 bg-white p-3 sm:grid-cols-12"
                >
                  <div className="sm:col-span-3">
                    <label className="text-[10px] font-bold uppercase text-slate-400">SKU *</label>
                    <input
                      type="text"
                      required
                      value={v.sku}
                      onChange={(e) => updateVariantField(idx, "sku", e.target.value)}
                      placeholder="YNX-88D-4UG5"
                      className="mt-0.5 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono text-xs uppercase"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label className="text-[10px] font-bold uppercase text-slate-400">
                      Tên biến thể *
                    </label>
                    <input
                      type="text"
                      required
                      value={v.name}
                      onChange={(e) => updateVariantField(idx, "name", e.target.value)}
                      placeholder="4U-G5 / Đỏ"
                      className="mt-0.5 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-[10px] font-bold uppercase text-slate-400">Giá VNĐ *</label>
                    <input
                      type="number"
                      min="1000"
                      required
                      value={v.price}
                      onChange={(e) => updateVariantField(idx, "price", e.target.value)}
                      className="mt-0.5 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-[10px] font-bold uppercase text-slate-400">Tồn kho *</label>
                    <input
                      type="number"
                      min="0"
                      required
                      value={v.stock}
                      onChange={(e) => updateVariantField(idx, "stock", e.target.value)}
                      className="mt-0.5 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div className="flex items-end justify-end gap-1 pt-4 sm:col-span-1">
                    <button
                      type="button"
                      onClick={() => removeVariantRow(idx)}
                      className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                      title="Xóa biến thể"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-5 py-2.5 text-xs font-bold text-slate-600"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-navy px-6 py-2.5 text-xs font-extrabold uppercase tracking-wider text-neon hover:bg-navy-soft disabled:opacity-50"
            >
              {saving ? "Đang lưu..." : isEdit ? "Lưu cập nhật" : "Tạo sản phẩm"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
