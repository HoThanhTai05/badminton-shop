import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import {
  BarChart3,
  Package,
  FolderTree,
  ShoppingCart,
  Users,
  Plus,
  Pencil,
  Trash2,
  Upload,
  Lock,
  Unlock,
} from "lucide-react";
import PageTransition from "../components/PageTransition";
import { useAuth } from "../context/AuthContext";
import { categoryAPI, orderAPI, productAPI, userAPI } from "../services/api";
import { formatVND, ORDER_STATUS_META, resolveImageUrl, slugify } from "../utils/format";

const EMPTY_PRODUCT = {
  category_id: "",
  name: "",
  slug: "",
  description: "",
  material: "Da bò thật nguyên tấm",
  color: "Đen nhám",
  price: "",
  original_price: "",
  stock: 10,
  image_url: "",
  is_featured: false,
  is_active: true,
};

export default function AdminDashboardPage() {
  const { isAdmin, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState("overview");
  const [stats, setStats] = useState(null);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);

  // Product Form State
  const [editingProductId, setEditingProductId] = useState(null);
  const [prodForm, setProdForm] = useState(EMPTY_PRODUCT);
  const [uploading, setUploading] = useState(false);

  // Category Form State
  const [editingCatId, setEditingCatId] = useState(null);
  const [catForm, setCatForm] = useState({ name: "", slug: "", description: "", image_url: "" });

  const loadAll = useCallback(async () => {
    try {
      const [sRes, pRes, cRes, oRes, uRes] = await Promise.all([
        orderAPI.getAdminStats(),
        productAPI.list({ include_inactive: true, page_size: 100 }),
        categoryAPI.list(),
        orderAPI.listAllAdmin(),
        userAPI.listAllAdmin(),
      ]);
      setStats(sRes.data);
      setProducts(pRes.data?.items || []);
      setCategories(cRes.data || []);
      setOrders(oRes.data || []);
      setUsers(uRes.data || []);
    } catch {
      toast.error("Không thể tải dữ liệu quản trị.");
    }
  }, []);

  useEffect(() => {
    if (!authLoading) {
      if (!isAdmin) {
        toast.error("Khu vực chỉ dành cho Quản trị viên.");
        navigate("/");
        return;
      }
      loadAll();
    }
  }, [authLoading, isAdmin, navigate, loadAll]);

  // --- PRODUCT CRUD ---
  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { data } = await productAPI.uploadImage(file);
      setProdForm((prev) => ({ ...prev, image_url: data.image_url }));
      toast.success("Tải ảnh lên thành công!");
    } catch (err) {
      toast.error(err.response?.data?.detail || "Lỗi upload ảnh.");
    } finally {
      setUploading(false);
    }
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    const payload = {
      ...prodForm,
      category_id: Number(prodForm.category_id),
      price: Number(prodForm.price),
      original_price: prodForm.original_price ? Number(prodForm.original_price) : null,
      stock: Number(prodForm.stock),
      slug: prodForm.slug || slugify(prodForm.name),
    };
    try {
      if (editingProductId) {
        await productAPI.update(editingProductId, payload);
        toast.success("Đã cập nhật sản phẩm.");
      } else {
        await productAPI.create(payload);
        toast.success("Đã thêm sản phẩm mới.");
      }
      setEditingProductId(null);
      setProdForm({ ...EMPTY_PRODUCT, category_id: categories[0]?.id || "" });
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Không thể lưu sản phẩm.");
    }
  };

  const handleDeleteProduct = async (id) => {
    if (!window.confirm("Bạn chắc chắn muốn xóa sản phẩm này?")) return;
    try {
      await productAPI.remove(id);
      toast.success("Đã xóa sản phẩm.");
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Không thể xóa sản phẩm.");
    }
  };

  // --- CATEGORY CRUD ---
  const handleSaveCategory = async (e) => {
    e.preventDefault();
    const payload = { ...catForm, slug: catForm.slug || slugify(catForm.name) };
    try {
      if (editingCatId) {
        await categoryAPI.update(editingCatId, payload);
        toast.success("Đã cập nhật danh mục.");
      } else {
        await categoryAPI.create(payload);
        toast.success("Đã tạo danh mục mới.");
      }
      setEditingCatId(null);
      setCatForm({ name: "", slug: "", description: "", image_url: "" });
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Lỗi lưu danh mục.");
    }
  };

  const handleDeleteCategory = async (id) => {
    if (!window.confirm("Xóa danh mục này?")) return;
    try {
      await categoryAPI.remove(id);
      toast.success("Đã xóa danh mục.");
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Không thể xóa danh mục.");
    }
  };

  // --- ORDER STATUS ---
  const handleStatusChange = async (orderId, nextStatus) => {
    try {
      await orderAPI.updateStatus(orderId, nextStatus);
      toast.success(`Đã chuyển trạng thái đơn sang ${nextStatus}.`);
      loadAll();
    } catch {
      toast.error("Không thể cập nhật trạng thái đơn.");
    }
  };

  // --- USER MANAGEMENT ---
  const handleToggleUser = async (u) => {
    try {
      await userAPI.updateAdmin(u.id, { is_active: !u.is_active });
      toast.success(u.is_active ? "Đã khóa tài khoản." : "Đã mở khóa tài khoản.");
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Không thể cập nhật người dùng.");
    }
  };

  const handleToggleRole = async (u) => {
    const nextRole = u.role === "admin" ? "user" : "admin";
    try {
      await userAPI.updateAdmin(u.id, { role: nextRole });
      toast.success(`Đã chuyển quyền ${u.username} thành ${nextRole}.`);
      loadAll();
    } catch {
      toast.error("Không thể đổi phân quyền.");
    }
  };

  const tabs = [
    { id: "overview", label: "Tổng quan", icon: BarChart3 },
    { id: "products", label: `Sản phẩm (${products.length})`, icon: Package },
    { id: "categories", label: `Danh mục (${categories.length})`, icon: FolderTree },
    { id: "orders", label: `Đơn hàng (${orders.length})`, icon: ShoppingCart },
    { id: "users", label: `Người dùng (${users.length})`, icon: Users },
  ];

  return (
    <PageTransition>
      <div className="mx-auto max-w-7xl px-6 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-noir/10 pb-6">
          <div>
            <p className="text-xs font-semibold tracking-[0.25em] text-leather uppercase">
              Atelier Noir Management
            </p>
            <h1 className="mt-1 font-serif text-3xl font-bold text-noir">
              Admin Dashboard
            </h1>
          </div>

          <div className="flex flex-wrap gap-2">
            {tabs.map((t) => (
              <motion.button
                key={t.id}
                whileTap={{ scale: 0.95 }}
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
                  tab === t.id
                    ? "bg-noir text-gold shadow-sm"
                    : "bg-white text-noir/70 border border-noir/10 hover:border-leather"
                }`}
              >
                <t.icon className="h-3.5 w-3.5" />
                {t.label}
              </motion.button>
            ))}
          </div>
        </div>

        {/* 1. OVERVIEW */}
        {tab === "overview" && stats && (
          <div className="mt-8 space-y-8">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "Tổng doanh thu (Đã thanh toán)", value: formatVND(stats.total_revenue) },
                { label: "Tổng số đơn hàng", value: stats.total_orders },
                { label: "Khách hàng & Tài khoản", value: stats.total_users },
                { label: "Sản phẩm trong kho", value: stats.total_products },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="rounded-2xl border border-noir/10 bg-white p-6 shadow-sm"
                >
                  <p className="text-xs font-medium text-noir/55">{kpi.label}</p>
                  <p className="mt-2 font-serif text-2xl font-bold text-noir">
                    {kpi.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-noir/10 bg-white p-6">
              <h2 className="font-serif text-lg font-semibold text-noir">
                Phân bố trạng thái đơn hàng
              </h2>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
                {Object.entries(stats.orders_by_status || {}).map(([st, count]) => (
                  <div key={st} className="rounded-xl bg-cream p-4 text-center">
                    <p className="text-xs font-semibold text-noir/60">{st}</p>
                    <p className="mt-1 font-serif text-2xl font-bold text-leather">
                      {count}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 2. PRODUCTS CRUD + IMAGE UPLOAD */}
        {tab === "products" && (
          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <form
              onSubmit={handleSaveProduct}
              className="h-fit space-y-3.5 rounded-2xl border border-noir/10 bg-white p-6 lg:col-span-4"
            >
              <h2 className="font-serif text-lg font-semibold text-noir">
                {editingProductId ? "Cập nhật sản phẩm" : "Thêm sản phẩm mới"}
              </h2>

              <select
                required
                value={prodForm.category_id}
                onChange={(e) => setProdForm({ ...prodForm, category_id: e.target.value })}
                className="w-full rounded-xl border border-noir/15 bg-cream px-3 py-2.5 text-xs"
              >
                <option value="">-- Chọn danh mục (Mũ / Ví da / Nịt) --</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>

              <input
                required
                placeholder="Tên sản phẩm"
                value={prodForm.name}
                onChange={(e) =>
                  setProdForm({
                    ...prodForm,
                    name: e.target.value,
                    slug: editingProductId ? prodForm.slug : slugify(e.target.value),
                  })
                }
                className="w-full rounded-xl border border-noir/15 bg-cream px-3 py-2.5 text-xs"
              />

              <div className="grid grid-cols-2 gap-2.5">
                <input
                  required
                  type="number"
                  placeholder="Giá bán (VNĐ)"
                  value={prodForm.price}
                  onChange={(e) => setProdForm({ ...prodForm, price: e.target.value })}
                  className="w-full rounded-xl border border-noir/15 bg-cream px-3 py-2.5 text-xs"
                />
                <input
                  required
                  type="number"
                  placeholder="Tồn kho"
                  value={prodForm.stock}
                  onChange={(e) => setProdForm({ ...prodForm, stock: e.target.value })}
                  className="w-full rounded-xl border border-noir/15 bg-cream px-3 py-2.5 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <input
                  placeholder="Chất liệu"
                  value={prodForm.material}
                  onChange={(e) => setProdForm({ ...prodForm, material: e.target.value })}
                  className="w-full rounded-xl border border-noir/15 bg-cream px-3 py-2.5 text-xs"
                />
                <input
                  placeholder="Màu sắc"
                  value={prodForm.color}
                  onChange={(e) => setProdForm({ ...prodForm, color: e.target.value })}
                  className="w-full rounded-xl border border-noir/15 bg-cream px-3 py-2.5 text-xs"
                />
              </div>

              <textarea
                rows={3}
                placeholder="Mô tả chi tiết sản phẩm"
                value={prodForm.description}
                onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })}
                className="w-full rounded-xl border border-noir/15 bg-cream px-3 py-2.5 text-xs"
              />

              <div className="space-y-2">
                <input
                  required
                  placeholder="URL ảnh hoặc upload bên dưới"
                  value={prodForm.image_url}
                  onChange={(e) => setProdForm({ ...prodForm, image_url: e.target.value })}
                  className="w-full rounded-xl border border-noir/15 bg-cream px-3 py-2.5 text-xs"
                />
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-leather/40 bg-cream-warm py-2.5 text-xs font-semibold text-leather hover:border-leather">
                  <Upload className="h-4 w-4" />
                  {uploading ? "Đang tải ảnh lên..." : "Upload ảnh từ máy tính"}
                  <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                </label>
              </div>

              <label className="flex items-center gap-2 text-xs text-noir/75">
                <input
                  type="checkbox"
                  checked={prodForm.is_featured}
                  onChange={(e) => setProdForm({ ...prodForm, is_featured: e.target.checked })}
                />
                Hiển thị nổi bật tại Trang chủ
              </label>

              <div className="flex gap-2 pt-2">
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  type="submit"
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-noir py-3 text-xs font-bold text-gold"
                >
                  <Plus className="h-4 w-4" />
                  {editingProductId ? "LƯU CẬP NHẬT" : "THÊM SẢN PHẨM"}
                </motion.button>
                {editingProductId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProductId(null);
                      setProdForm(EMPTY_PRODUCT);
                    }}
                    className="rounded-xl border border-noir/15 px-4 text-xs"
                  >
                    Hủy
                  </button>
                )}
              </div>
            </form>

            <div className="overflow-x-auto rounded-2xl border border-noir/10 bg-white lg:col-span-8">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-noir/10 bg-cream text-[11px] uppercase text-noir/60">
                  <tr>
                    <th className="p-4">Sản phẩm</th>
                    <th className="p-4">Danh mục</th>
                    <th className="p-4">Giá</th>
                    <th className="p-4">Kho</th>
                    <th className="p-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-noir/5">
                  {products.map((p) => (
                    <tr key={p.id} className="hover:bg-cream/50">
                      <td className="flex items-center gap-3 p-4">
                        <img
                          src={resolveImageUrl(p.image_url)}
                          alt={p.name}
                          className="h-11 w-11 rounded-lg object-cover"
                        />
                        <span className="font-semibold text-noir">{p.name}</span>
                      </td>
                      <td className="p-4 text-noir/65">{p.category?.name}</td>
                      <td className="p-4 font-bold text-leather">{formatVND(p.price)}</td>
                      <td className="p-4">{p.stock}</td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => {
                            setEditingProductId(p.id);
                            setProdForm({
                              category_id: p.category_id,
                              name: p.name,
                              slug: p.slug,
                              description: p.description,
                              material: p.material,
                              color: p.color,
                              price: p.price,
                              original_price: p.original_price || "",
                              stock: p.stock,
                              image_url: p.image_url,
                              is_featured: p.is_featured,
                              is_active: p.is_active,
                            });
                          }}
                          className="mr-2 rounded-lg p-1.5 text-noir/70 hover:bg-cream hover:text-leather"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteProduct(p.id)}
                          className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 3. CATEGORIES CRUD */}
        {tab === "categories" && (
          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <form
              onSubmit={handleSaveCategory}
              className="h-fit space-y-3.5 rounded-2xl border border-noir/10 bg-white p-6 lg:col-span-4"
            >
              <h2 className="font-serif text-lg font-semibold">
                {editingCatId ? "Sửa danh mục" : "Thêm danh mục"}
              </h2>
              <input
                required
                placeholder="Tên danh mục"
                value={catForm.name}
                onChange={(e) =>
                  setCatForm({
                    ...catForm,
                    name: e.target.value,
                    slug: editingCatId ? catForm.slug : slugify(e.target.value),
                  })
                }
                className="w-full rounded-xl border border-noir/15 bg-cream px-3 py-2.5 text-xs"
              />
              <input
                placeholder="Slug (tự động tạo)"
                value={catForm.slug}
                onChange={(e) => setCatForm({ ...catForm, slug: e.target.value })}
                className="w-full rounded-xl border border-noir/15 bg-cream px-3 py-2.5 text-xs"
              />
              <textarea
                rows={3}
                placeholder="Mô tả"
                value={catForm.description}
                onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
                className="w-full rounded-xl border border-noir/15 bg-cream px-3 py-2.5 text-xs"
              />
              <input
                placeholder="URL ảnh đại diện"
                value={catForm.image_url}
                onChange={(e) => setCatForm({ ...catForm, image_url: e.target.value })}
                className="w-full rounded-xl border border-noir/15 bg-cream px-3 py-2.5 text-xs"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-noir py-3 text-xs font-bold text-gold"
              >
                {editingCatId ? "LƯU DANH MỤC" : "TẠO DANH MỤC"}
              </button>
            </form>

            <div className="space-y-3 lg:col-span-8">
              {categories.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-2xl border border-noir/10 bg-white p-4"
                >
                  <div>
                    <p className="font-serif text-base font-semibold text-noir">{c.name}</p>
                    <p className="text-xs text-noir/55">/{c.slug} — {c.description}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setEditingCatId(c.id);
                        setCatForm({
                          name: c.name,
                          slug: c.slug,
                          description: c.description || "",
                          image_url: c.image_url || "",
                        });
                      }}
                      className="rounded-lg p-2 hover:bg-cream"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteCategory(c.id)}
                      className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 4. ORDERS MANAGEMENT */}
        {tab === "orders" && (
          <div className="mt-8 space-y-4">
            {orders.map((order) => {
              const badge = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.Pending;
              return (
                <div
                  key={order.id}
                  className="rounded-2xl border border-noir/10 bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-noir">
                        {order.order_code} • {order.shipping_name} ({order.shipping_phone})
                      </p>
                      <p className="text-xs text-noir/55">{order.shipping_address}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${badge.color}`}>
                        {badge.label}
                      </span>
                      <select
                        value={order.status}
                        onChange={(e) => handleStatusChange(order.id, e.target.value)}
                        className="rounded-xl border border-noir/20 bg-cream px-3 py-1.5 text-xs font-semibold"
                      >
                        {["Pending", "Paid", "Shipping", "Completed", "Cancelled"].map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap justify-between border-t border-noir/10 pt-3 text-xs text-noir/70">
                    <span>
                      {order.items?.map((i) => `${i.product_name} (×${i.quantity})`).join(", ")}
                    </span>
                    <strong className="font-serif text-base text-leather">
                      {formatVND(order.total_amount)}
                    </strong>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* 5. USERS MANAGEMENT */}
        {tab === "users" && (
          <div className="mt-8 overflow-x-auto rounded-2xl border border-noir/10 bg-white">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-noir/10 bg-cream text-[11px] uppercase text-noir/60">
                <tr>
                  <th className="p-4">Người dùng</th>
                  <th className="p-4">Email</th>
                  <th className="p-4">Nguồn</th>
                  <th className="p-4">Quyền</th>
                  <th className="p-4">Trạng thái</th>
                  <th className="p-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-noir/5">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="p-4 font-semibold text-noir">
                      {u.full_name || u.username}
                    </td>
                    <td className="p-4 text-noir/70">{u.email}</td>
                    <td className="p-4 uppercase text-noir/55">{u.auth_provider}</td>
                    <td className="p-4">
                      <span className="rounded-full bg-cream-warm px-2.5 py-1 font-semibold uppercase text-leather">
                        {u.role}
                      </span>
                    </td>
                    <td className="p-4">
                      <span
                        className={`font-semibold ${
                          u.is_active ? "text-emerald-700" : "text-rose-600"
                        }`}
                      >
                        {u.is_active ? "Hoạt động" : "Đang khóa"}
                      </span>
                    </td>
                    <td className="p-4 text-right space-x-2">
                      <button
                        onClick={() => handleToggleRole(u)}
                        className="rounded-lg border border-noir/15 px-3 py-1.5 font-semibold hover:border-gold"
                      >
                        Đổi quyền
                      </button>
                      <button
                        onClick={() => handleToggleUser(u)}
                        className="inline-flex items-center gap-1 rounded-lg border border-noir/15 px-3 py-1.5 font-semibold hover:border-rose-400"
                      >
                        {u.is_active ? (
                          <>
                            <Lock className="h-3.5 w-3.5" /> Khóa
                          </>
                        ) : (
                          <>
                            <Unlock className="h-3.5 w-3.5" /> Mở
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </PageTransition>
  );
}
