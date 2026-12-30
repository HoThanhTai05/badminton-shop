import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  BarChart3,
  Package,
  ShoppingBag,
  Users,
  Tags,
  TicketPercent,
  MessageSquare,
  AlertTriangle,
  Plus,
  Edit3,
  Trash2,
  Printer,
  Lock,
  Unlock,
  Eye,
  EyeOff,
  Star,
  TrendingUp,
  Search,
} from "lucide-react";
import PageTransition from "../components/PageTransition";
import InvoicePrintModal from "../components/admin/InvoicePrintModal";
import ProductFormModal from "../components/admin/ProductFormModal";
import { useAuth } from "../context/AuthContext";
import {
  brandAPI,
  categoryAPI,
  couponAPI,
  orderAPI,
  productAPI,
  reviewAPI,
  userAPI,
} from "../services/api";
import {
  ORDER_STATUS_META,
  formatDateTime,
  formatVND,
  resolveImageUrl,
  slugify,
} from "../utils/format";

const TABS = [
  { id: "dashboard", label: "Dashboard & Thống kê", icon: BarChart3 },
  { id: "products", label: "Sản phẩm & Biến thể", icon: Package },
  { id: "orders", label: "Đơn hàng & Hóa đơn", icon: ShoppingBag },
  { id: "taxonomy", label: "Danh mục & Hãng", icon: Tags },
  { id: "coupons", label: "Mã giảm giá", icon: TicketPercent },
  { id: "reviews", label: "Đánh giá", icon: MessageSquare },
  { id: "users", label: "Người dùng", icon: Users },
];

export default function AdminDashboardPage() {
  const { isAuthenticated, isAdmin, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("dashboard");
  const [chartMode, setChartMode] = useState("day"); // day | month

  // Data states
  const [stats, setStats] = useState(null);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [orders, setOrders] = useState([]);
  const [orderStatusFilter, setOrderStatusFilter] = useState("");
  const [coupons, setCoupons] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState("");

  // Modals
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [invoiceOrder, setInvoiceOrder] = useState(null);

  // Taxonomy forms
  const [catForm, setCatForm] = useState({ id: null, name: "", slug: "" });
  const [brandForm, setBrandForm] = useState({ id: null, name: "", logo_url: "" });

  // Coupon form
  const [couponForm, setCouponForm] = useState({
    id: null,
    code: "",
    discount_type: "percent",
    discount_value: 10,
    min_order_amount: 0,
    max_uses: 100,
    expires_at: "",
    is_active: true,
  });

  // User create modal
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [newUserForm, setNewUserForm] = useState({
    username: "",
    email: "",
    password: "",
    full_name: "",
    phone: "",
    role: "customer",
    status: "active",
  });

  useEffect(() => {
    if (!authLoading && (!isAuthenticated || !isAdmin)) {
      toast.error("Trang quản trị chỉ dành cho tài khoản Admin.");
      navigate("/auth");
    }
  }, [authLoading, isAuthenticated, isAdmin]);

  const loadAll = async () => {
    try {
      const [st, pr, ca, br, od, cp, rv, us] = await Promise.all([
        orderAPI.getAdminStats(),
        productAPI.list({ include_inactive: true, page_size: 100 }),
        categoryAPI.list(),
        brandAPI.list(),
        orderAPI.listAllAdmin(orderStatusFilter ? { status: orderStatusFilter } : {}),
        couponAPI.listAdmin(),
        reviewAPI.listAdmin(),
        userAPI.listAllAdmin(userSearch ? { q: userSearch } : {}),
      ]);
      setStats(st.data);
      setProducts(pr.data.items || []);
      setCategories(ca.data || []);
      setBrands(br.data || []);
      setOrders(od.data || []);
      setCoupons(cp.data || []);
      setReviews(rv.data || []);
      setUsers(us.data || []);
    } catch {
      toast.error("Không thể tải dữ liệu quản trị.");
    }
  };

  useEffect(() => {
    if (isAuthenticated && isAdmin) {
      loadAll();
    }
  }, [isAuthenticated, isAdmin, orderStatusFilter]);

  const handleQuickRestock = async (variantId, currentStock) => {
    try {
      await productAPI.updateVariant(variantId, { stock: currentStock + 10 });
      toast.success("Đã nhập thêm +10 vào tồn kho!");
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Không thể cập nhật tồn kho.");
    }
  };

  const handleDeleteProduct = async (id) => {
    if (!confirm("Xóa (hoặc ẩn) sản phẩm này?")) return;
    try {
      await productAPI.remove(id);
      toast.success("Đã xóa/ẩn sản phẩm.");
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Không thể xóa sản phẩm.");
    }
  };

  const handleOrderStatusChange = async (orderId, nextStatus) => {
    try {
      await orderAPI.updateStatus(orderId, nextStatus);
      toast.success("Đã cập nhật trạng thái đơn hàng!");
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Cập nhật trạng thái thất bại.");
    }
  };

  // Category CRUD
  const handleSaveCategory = async (e) => {
    e.preventDefault();
    try {
      if (catForm.id) {
        await categoryAPI.update(catForm.id, { name: catForm.name, slug: catForm.slug });
        toast.success("Đã cập nhật danh mục!");
      } else {
        await categoryAPI.create({ name: catForm.name, slug: catForm.slug });
        toast.success("Đã thêm danh mục!");
      }
      setCatForm({ id: null, name: "", slug: "" });
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Lưu danh mục thất bại.");
    }
  };

  const handleDeleteCategory = async (id) => {
    if (!confirm("Xóa danh mục này?")) return;
    try {
      await categoryAPI.remove(id);
      toast.success("Đã xóa danh mục.");
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Không thể xóa danh mục.");
    }
  };

  // Brand CRUD
  const handleSaveBrand = async (e) => {
    e.preventDefault();
    try {
      if (brandForm.id) {
        await brandAPI.update(brandForm.id, {
          name: brandForm.name,
          logo_url: brandForm.logo_url || null,
        });
        toast.success("Đã cập nhật thương hiệu!");
      } else {
        await brandAPI.create({
          name: brandForm.name,
          logo_url: brandForm.logo_url || null,
        });
        toast.success("Đã thêm thương hiệu!");
      }
      setBrandForm({ id: null, name: "", logo_url: "" });
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Lưu thương hiệu thất bại.");
    }
  };

  const handleDeleteBrand = async (id) => {
    if (!confirm("Xóa thương hiệu này?")) return;
    try {
      await brandAPI.remove(id);
      toast.success("Đã xóa thương hiệu.");
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Không thể xóa thương hiệu.");
    }
  };

  // Coupon CRUD
  const handleSaveCoupon = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        code: couponForm.code.trim().toUpperCase(),
        discount_type: couponForm.discount_type,
        discount_value: Number(couponForm.discount_value),
        min_order_amount: Number(couponForm.min_order_amount || 0),
        max_uses: Number(couponForm.max_uses || 100),
        expires_at: couponForm.expires_at ? new Date(couponForm.expires_at).toISOString() : null,
        is_active: couponForm.is_active,
      };
      if (couponForm.id) {
        await couponAPI.update(couponForm.id, payload);
        toast.success("Đã cập nhật mã giảm giá!");
      } else {
        await couponAPI.create(payload);
        toast.success("Đã tạo mã giảm giá mới!");
      }
      setCouponForm({
        id: null,
        code: "",
        discount_type: "percent",
        discount_value: 10,
        min_order_amount: 0,
        max_uses: 100,
        expires_at: "",
        is_active: true,
      });
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Lưu mã giảm giá thất bại.");
    }
  };

  const handleToggleCoupon = async (cp) => {
    try {
      await couponAPI.update(cp.id, { is_active: !cp.is_active });
      toast.success(cp.is_active ? "Đã tắt mã giảm giá." : "Đã bật mã giảm giá.");
      loadAll();
    } catch {}
  };

  const handleDeleteCoupon = async (id) => {
    if (!confirm("Xóa mã giảm giá này?")) return;
    try {
      await couponAPI.remove(id);
      toast.success("Đã xóa mã giảm giá.");
      loadAll();
    } catch {}
  };

  // Review Moderation
  const handleModerateReview = async (rev) => {
    try {
      await reviewAPI.moderate(rev.id, !rev.is_hidden);
      toast.success(rev.is_hidden ? "Đã hiện lại bình luận." : "Đã ẩn bình luận vi phạm.");
      loadAll();
    } catch {}
  };

  const handleDeleteReview = async (id) => {
    if (!confirm("Xóa vĩnh viễn đánh giá này?")) return;
    try {
      await reviewAPI.remove(id);
      toast.success("Đã xóa đánh giá.");
      loadAll();
    } catch {}
  };

  // Users CRUD & Lock/Unlock
  const handleToggleUserStatus = async (u) => {
    const nextStatus = u.status === "active" ? "locked" : "active";
    try {
      await userAPI.updateAdmin(u.id, { status: nextStatus });
      toast.success(nextStatus === "locked" ? "Đã khóa tài khoản." : "Đã mở khóa tài khoản.");
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Không thể thay đổi trạng thái tài khoản.");
    }
  };

  const handleToggleUserRole = async (u) => {
    const nextRole = u.role === "admin" ? "customer" : "admin";
    try {
      await userAPI.updateAdmin(u.id, { role: nextRole });
      toast.success(`Đã đổi vai trò sang ${nextRole}.`);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Không thể đổi vai trò.");
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
      await userAPI.createAdmin(newUserForm);
      toast.success("Đã tạo tài khoản người dùng mới!");
      setUserModalOpen(false);
      setNewUserForm({
        username: "",
        email: "",
        password: "",
        full_name: "",
        phone: "",
        role: "customer",
        status: "active",
      });
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Tạo người dùng thất bại.");
    }
  };

  if (!isAdmin) return null;

  const chartPoints =
    chartMode === "day" ? stats?.revenue_by_day || [] : stats?.revenue_by_month || [];
  const maxChartRev = Math.max(1, ...chartPoints.map((p) => Number(p.revenue || 0)));

  return (
    <PageTransition>
      <div className="no-print mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Top Admin Header */}
        <div className="rounded-3xl bg-navy p-6 text-white shadow-sport">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-widest text-neon">
                SmashPro Management Center
              </span>
              <h1 className="mt-1 font-display text-4xl font-extrabold uppercase tracking-tight">
                Bảng Điều Khiển Quản Trị
              </h1>
            </div>
            {stats?.low_stock_count > 0 && (
              <button
                onClick={() => setActiveTab("dashboard")}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-500/20 px-4 py-2.5 text-xs font-extrabold text-amber-300 ring-1 ring-amber-400/40 hover:bg-amber-500/30"
              >
                <AlertTriangle className="h-4 w-4" />
                {stats.low_stock_count} biến thể sắp hết hàng (≤ 5)
              </button>
            )}
          </div>

          {/* Navigation Tabs */}
          <div className="mt-6 flex flex-wrap gap-2">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold uppercase tracking-wider transition ${
                  activeTab === t.id
                    ? "bg-neon text-navy shadow-neon"
                    : "bg-white/10 text-slate-200 hover:bg-white/20"
                }`}
              >
                <t.icon className="h-4 w-4" />
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* ============================================================
            TAB 1: DASHBOARD STATS + CHARTS + LOW STOCK ALERT (<= 5)
        ============================================================ */}
        {activeTab === "dashboard" && stats && (
          <div className="mt-7 space-y-6">
            {/* KPI Cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="text-xs font-bold uppercase text-slate-400">Tổng doanh thu</div>
                <div className="mt-2 font-display text-3xl font-extrabold text-sport">
                  {formatVND(stats.total_revenue)}
                </div>
                <div className="mt-1 text-xs text-slate-500">Không tính đơn đã hủy</div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="text-xs font-bold uppercase text-slate-400">Tổng đơn hàng</div>
                <div className="mt-2 font-display text-3xl font-extrabold text-navy">
                  {stats.total_orders}
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  Chờ: {stats.pending_orders} • Giao xong: {stats.delivered_orders}
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="text-xs font-bold uppercase text-slate-400">Khách hàng &amp; Admin</div>
                <div className="mt-2 font-display text-3xl font-extrabold text-navy">
                  {stats.total_users}
                </div>
                <div className="mt-1 text-xs text-slate-500">Tổng sản phẩm: {stats.total_products}</div>
              </div>
              <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-5 shadow-sm">
                <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase text-amber-800">
                  <AlertTriangle className="h-4 w-4" /> Cảnh báo sắp hết hàng
                </div>
                <div className="mt-2 font-display text-3xl font-extrabold text-amber-900">
                  {stats.low_stock_count} biến thể
                </div>
                <div className="mt-1 text-xs text-amber-700">Các biến thể có tồn kho ≤ 5</div>
              </div>
            </div>

            {/* Charts + Top Selling */}
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-8">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-2xl font-extrabold uppercase text-navy">
                      Biểu đồ doanh thu
                    </h2>
                    <p className="text-xs text-slate-500">
                      Theo dõi doanh thu &amp; số đơn theo thời gian thực
                    </p>
                  </div>
                  <div className="inline-flex rounded-xl bg-slate-100 p-1">
                    <button
                      onClick={() => setChartMode("day")}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                        chartMode === "day" ? "bg-navy text-neon" : "text-slate-600"
                      }`}
                    >
                      7 ngày qua
                    </button>
                    <button
                      onClick={() => setChartMode("month")}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                        chartMode === "month" ? "bg-navy text-neon" : "text-slate-600"
                      }`}
                    >
                      6 tháng qua
                    </button>
                  </div>
                </div>

                <div className="mt-6 flex h-56 items-end gap-3 border-b border-slate-200 pb-2">
                  {chartPoints.map((pt) => {
                    const pct = Math.max(4, Math.round((Number(pt.revenue) / maxChartRev) * 100));
                    return (
                      <div key={pt.label} className="flex flex-1 flex-col items-center gap-2">
                        <span className="text-[10px] font-bold text-slate-600">
                          {Number(pt.revenue) > 0
                            ? `${Math.round(Number(pt.revenue) / 1000)}k`
                            : "0"}
                        </span>
                        <div className="flex h-40 w-full items-end justify-center">
                          <div
                            style={{ height: `${pct}%` }}
                            title={`${pt.label}: ${formatVND(pt.revenue)} (${pt.orders} đơn)`}
                            className="w-full max-w-[44px] rounded-t-lg bg-gradient-to-t from-navy to-neon-dark transition-all duration-500"
                          />
                        </div>
                        <span className="text-[11px] font-bold text-slate-500">{pt.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Top Products */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-4">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-sport" />
                  <h2 className="font-display text-2xl font-extrabold uppercase text-navy">
                    Sản phẩm bán chạy
                  </h2>
                </div>
                <div className="mt-4 space-y-3">
                  {stats.top_products.length === 0 ? (
                    <p className="text-xs text-slate-500">Chưa có dữ liệu bán hàng.</p>
                  ) : (
                    stats.top_products.map((tp, idx) => (
                      <div
                        key={tp.product_name}
                        className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 p-3 text-xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy font-extrabold text-neon">
                            {idx + 1}
                          </span>
                          <span className="truncate font-bold text-navy">{tp.product_name}</span>
                        </div>
                        <div className="shrink-0 text-right">
                          <div className="font-extrabold text-sport">{tp.total_sold} đã bán</div>
                          <div className="text-[10px] text-slate-500">{formatVND(tp.revenue)}</div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* LOW STOCK ALERT TABLE (stock <= 5) */}
            <div className="overflow-hidden rounded-2xl border-2 border-amber-300 bg-white shadow-sm">
              <div className="flex items-center justify-between bg-amber-50 px-6 py-4">
                <div className="flex items-center gap-2.5">
                  <AlertTriangle className="h-5 w-5 text-amber-600" />
                  <div>
                    <h2 className="font-display text-2xl font-extrabold uppercase text-amber-950">
                      Cảnh báo tồn kho sắp hết (stock ≤ 5)
                    </h2>
                    <p className="text-xs text-amber-800">
                      Cần nhập thêm hàng sớm cho các phân loại vợt/giày/túi bên dưới
                    </p>
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-3">SKU</th>
                      <th className="px-5 py-3">Sản phẩm</th>
                      <th className="px-5 py-3">Phân loại</th>
                      <th className="px-5 py-3">Giá</th>
                      <th className="px-5 py-3 text-center">Tồn kho</th>
                      <th className="px-5 py-3 text-right">Thao tác nhanh</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {stats.low_stock_variants.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-5 py-8 text-center text-xs text-slate-500">
                          Tuyệt vời! Tất cả biến thể đều có tồn kho trên 5 sản phẩm.
                        </td>
                      </tr>
                    ) : (
                      stats.low_stock_variants.map((v) => (
                        <tr key={v.variant_id} className="hover:bg-amber-50/40">
                          <td className="px-5 py-3 font-mono text-xs font-bold text-navy">
                            {v.sku}
                          </td>
                          <td className="px-5 py-3">
                            <div className="font-bold text-navy">{v.product_name}</div>
                            <div className="text-xs text-slate-500">{v.brand_name}</div>
                          </td>
                          <td className="px-5 py-3 text-xs font-semibold text-slate-700">
                            {v.variant_name}
                          </td>
                          <td className="px-5 py-3 font-bold text-navy">{formatVND(v.price)}</td>
                          <td className="px-5 py-3 text-center">
                            <span
                              className={`inline-block rounded-full px-3 py-0.5 text-xs font-extrabold ${
                                v.stock === 0
                                  ? "bg-rose-100 text-rose-700"
                                  : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              Còn {v.stock}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-right">
                            <button
                              onClick={() => handleQuickRestock(v.variant_id, v.stock)}
                              className="rounded-lg bg-navy px-3 py-1.5 text-xs font-extrabold text-neon hover:bg-navy-soft"
                            >
                              +10 Kho
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================
            TAB 2: PRODUCTS + VARIANTS + IMAGES CRUD
        ============================================================ */}
        {activeTab === "products" && (
          <div className="mt-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-3xl font-extrabold uppercase text-navy">
                Quản lý sản phẩm &amp; biến thể ({products.length})
              </h2>
              <button
                onClick={() => {
                  setEditingProduct(null);
                  setProductModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-neon px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-navy shadow-neon hover:bg-neon-dark"
              >
                <Plus className="h-4 w-4" /> Thêm sản phẩm mới
              </button>
            </div>

            <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Sản phẩm</th>
                      <th className="px-4 py-3">Danh mục / Hãng</th>
                      <th className="px-4 py-3">Biến thể (Giá &amp; Tồn)</th>
                      <th className="px-4 py-3 text-center">Trạng thái</th>
                      <th className="px-4 py-3 text-right">Hành động</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {products.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={resolveImageUrl(p.thumbnail_url)}
                              alt={p.name}
                              className="h-12 w-12 rounded-lg object-cover ring-1 ring-slate-200"
                            />
                            <div>
                              <div className="font-bold text-navy">{p.name}</div>
                              <div className="font-mono text-[11px] text-slate-400">
                                {p.images?.length || 0} ảnh • /{p.slug}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <div className="font-bold text-navy">{p.category?.name}</div>
                          <div className="text-slate-500">{p.brand?.name}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1.5">
                            {(p.variants || []).map((v) => (
                              <span
                                key={v.id}
                                className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                                  v.stock <= 5
                                    ? "bg-amber-100 text-amber-800"
                                    : "bg-slate-100 text-slate-700"
                                }`}
                              >
                                {v.name}: {formatVND(v.price)} ({v.stock})
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-center whitespace-nowrap">
                          <span
                            className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold ${
                              p.is_active
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-slate-200 text-slate-600"
                            }`}
                          >
                            {p.is_active ? "Đang bán" : "Đang ẩn"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex gap-1">
                            <button
                              onClick={() => {
                                setEditingProduct(p);
                                setProductModalOpen(true);
                              }}
                              className="rounded-lg p-1.5 text-navy hover:bg-slate-200"
                              title="Chỉnh sửa"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteProduct(p.id)}
                              className="rounded-lg p-1.5 text-sport hover:bg-rose-50"
                              title="Xóa"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================
            TAB 3: ORDERS + STATUS FILTER + PRINTABLE INVOICE
        ============================================================ */}
        {activeTab === "orders" && (
          <div className="mt-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-3xl font-extrabold uppercase text-navy">
                Quản lý đơn hàng ({orders.length})
              </h2>
              <select
                value={orderStatusFilter}
                onChange={(e) => setOrderStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-navy"
              >
                <option value="">Tất cả trạng thái</option>
                <option value="pending">Chờ xác nhận (pending)</option>
                <option value="confirmed">Đã xác nhận (confirmed)</option>
                <option value="shipping">Đang giao hàng (shipping)</option>
                <option value="delivered">Đã giao thành công (delivered)</option>
                <option value="cancelled">Đã hủy (cancelled)</option>
              </select>
            </div>

            <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Mã đơn</th>
                      <th className="px-4 py-3">Khách nhận</th>
                      <th className="px-4 py-3">Thanh toán</th>
                      <th className="px-4 py-3 text-right">Tổng tiền</th>
                      <th className="px-4 py-3">Trạng thái</th>
                      <th className="px-4 py-3 text-right">Hóa đơn</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {orders.map((o) => {
                      const pay = o.payments?.[0];
                      return (
                        <tr key={o.id} className="hover:bg-slate-50">
                          <td className="px-4 py-3">
                            <div className="font-mono text-xs font-extrabold text-navy">
                              {o.order_code}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {formatDateTime(o.created_at)}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs">
                            <div className="font-bold text-navy">{o.receiver_name}</div>
                            <div className="text-slate-500">{o.receiver_phone}</div>
                            <div className="max-w-[220px] truncate text-slate-500">
                              {o.shipping_address}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs">
                            <span className="font-bold uppercase text-navy">
                              {pay?.method || "cod"}
                            </span>
                            <div className="text-[11px] text-slate-500">
                              {pay?.status || "pending"}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right font-extrabold text-sport">
                            {formatVND(o.total_amount)}
                          </td>
                          <td className="px-4 py-3">
                            <select
                              value={o.status}
                              onChange={(e) => handleOrderStatusChange(o.id, e.target.value)}
                              className={`rounded-lg border px-2.5 py-1 text-xs font-bold ${
                                ORDER_STATUS_META[o.status]?.color || ""
                              }`}
                            >
                              <option value="pending">Chờ xác nhận</option>
                              <option value="confirmed">Đã xác nhận</option>
                              <option value="shipping">Đang giao hàng</option>
                              <option value="delivered">Đã giao</option>
                              <option value="cancelled">Đã hủy</option>
                            </select>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              onClick={() => setInvoiceOrder(o)}
                              className="inline-flex items-center gap-1 rounded-lg bg-navy px-3 py-1.5 text-xs font-bold text-neon hover:bg-navy-soft"
                            >
                              <Printer className="h-3.5 w-3.5" /> In HĐ
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================
            TAB 4: CATEGORIES & BRANDS CRUD
        ============================================================ */}
        {activeTab === "taxonomy" && (
          <div className="mt-7 grid gap-6 lg:grid-cols-2">
            {/* Categories */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="font-display text-2xl font-extrabold uppercase text-navy">
                Quản lý Danh mục ({categories.length})
              </h2>
              <form onSubmit={handleSaveCategory} className="mt-4 flex flex-wrap gap-2">
                <input
                  type="text"
                  required
                  placeholder="Tên danh mục (VD: Vợt cầu lông)"
                  value={catForm.name}
                  onChange={(e) =>
                    setCatForm({
                      ...catForm,
                      name: e.target.value,
                      slug: catForm.id ? catForm.slug : slugify(e.target.value),
                    })
                  }
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  required
                  placeholder="slug"
                  value={catForm.slug}
                  onChange={(e) => setCatForm({ ...catForm, slug: e.target.value })}
                  className="w-36 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-navy px-4 py-2 text-xs font-extrabold text-neon"
                >
                  {catForm.id ? "Cập nhật" : "Thêm"}
                </button>
                {catForm.id && (
                  <button
                    type="button"
                    onClick={() => setCatForm({ id: null, name: "", slug: "" })}
                    className="rounded-xl border px-3 py-2 text-xs"
                  >
                    Hủy
                  </button>
                )}
              </form>

              <ul className="mt-4 divide-y divide-slate-100">
                {categories.map((c) => (
                  <li key={c.id} className="flex items-center justify-between py-2.5 text-sm">
                    <div>
                      <span className="font-bold text-navy">{c.name}</span>
                      <span className="ml-2 font-mono text-xs text-slate-400">/{c.slug}</span>
                      <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold">
                        {c.product_count} sp
                      </span>
                    </div>
                    <div className="flex gap-1">
                      <button
                        onClick={() => setCatForm({ id: c.id, name: c.name, slug: c.slug })}
                        className="rounded p-1.5 text-navy hover:bg-slate-100"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteCategory(c.id)}
                        className="rounded p-1.5 text-sport hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {/* Brands */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="font-display text-2xl font-extrabold uppercase text-navy">
                Quản lý Thương hiệu ({brands.length})
              </h2>
              <form onSubmit={handleSaveBrand} className="mt-4 flex flex-wrap gap-2">
                <input
                  type="text"
                  required
                  placeholder="Tên hãng (VD: Yonex)"
                  value={brandForm.name}
                  onChange={(e) => setBrandForm({ ...brandForm, name: e.target.value })}
                  className="w-36 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  placeholder="Logo URL (tùy chọn)"
                  value={brandForm.logo_url}
                  onChange={(e) => setBrandForm({ ...brandForm, logo_url: e.target.value })}
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-navy px-4 py-2 text-xs font-extrabold text-neon"
                >
                  {brandForm.id ? "Cập nhật" : "Thêm"}
                </button>
                {brandForm.id && (
                  <button
                    type="button"
                    onClick={() => setBrandForm({ id: null, name: "", logo_url: "" })}
                    className="rounded-xl border px-3 py-2 text-xs"
                  >
                    Hủy
                  </button>
                )}
              </form>

              <ul className="mt-4 divide-y divide-slate-100">
                {brands.map((b) => (
                  <li key={b.id} className="flex items-center justify-between py-2.5 text-sm">
                    <div>
                      <span className="font-bold text-navy">{b.name}</span>
                      <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold">
                        {b.product_count} sp
                      </span>
                    </div>
                    <div className="flex gap-1">
                      <button
                        onClick={() =>
                          setBrandForm({ id: b.id, name: b.name, logo_url: b.logo_url || "" })
                        }
                        className="rounded p-1.5 text-navy hover:bg-slate-100"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteBrand(b.id)}
                        className="rounded p-1.5 text-sport hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* ============================================================
            TAB 5: COUPONS CRUD
        ============================================================ */}
        {activeTab === "coupons" && (
          <div className="mt-7 grid gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleSaveCoupon}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-4 space-y-3"
            >
              <h2 className="font-display text-2xl font-extrabold uppercase text-navy">
                {couponForm.id ? "Sửa mã giảm giá" : "Tạo mã giảm giá mới"}
              </h2>
              <div>
                <label className="text-xs font-bold uppercase text-slate-600">Mã Code *</label>
                <input
                  type="text"
                  required
                  value={couponForm.code}
                  onChange={(e) =>
                    setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })
                  }
                  placeholder="CAULONG15"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm uppercase"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold uppercase text-slate-600">Loại giảm</label>
                  <select
                    value={couponForm.discount_type}
                    onChange={(e) =>
                      setCouponForm({ ...couponForm, discount_type: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                  >
                    <option value="percent">Phần trăm (%)</option>
                    <option value="fixed">Số tiền cố định (₫)</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-slate-600">Giá trị *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={couponForm.discount_value}
                    onChange={(e) =>
                      setCouponForm({ ...couponForm, discount_value: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold uppercase text-slate-600">
                    Đơn tối thiểu (₫)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={couponForm.min_order_amount}
                    onChange={(e) =>
                      setCouponForm({ ...couponForm, min_order_amount: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-slate-600">Lượt dùng tối đa</label>
                  <input
                    type="number"
                    min="1"
                    value={couponForm.max_uses}
                    onChange={(e) => setCouponForm({ ...couponForm, max_uses: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-slate-600">Hạn sử dụng</label>
                <input
                  type="datetime-local"
                  value={couponForm.expires_at}
                  onChange={(e) => setCouponForm({ ...couponForm, expires_at: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-bold text-navy">
                <input
                  type="checkbox"
                  checked={couponForm.is_active}
                  onChange={(e) => setCouponForm({ ...couponForm, is_active: e.target.checked })}
                />
                Kích hoạt mã giảm giá
              </label>

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 rounded-xl bg-navy py-2.5 text-xs font-extrabold uppercase text-neon"
                >
                  {couponForm.id ? "Cập nhật mã" : "Tạo mã"}
                </button>
                {couponForm.id && (
                  <button
                    type="button"
                    onClick={() =>
                      setCouponForm({
                        id: null,
                        code: "",
                        discount_type: "percent",
                        discount_value: 10,
                        min_order_amount: 0,
                        max_uses: 100,
                        expires_at: "",
                        is_active: true,
                      })
                    }
                    className="rounded-xl border px-3 py-2 text-xs"
                  >
                    Hủy
                  </button>
                )}
              </div>
            </form>

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-8">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Mã Code</th>
                    <th className="px-4 py-3">Mức giảm</th>
                    <th className="px-4 py-3">Đơn tối thiểu</th>
                    <th className="px-4 py-3">Lượt dùng</th>
                    <th className="px-4 py-3">Trạng thái</th>
                    <th className="px-4 py-3 text-right">Hành động</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {coupons.map((cp) => (
                    <tr key={cp.id}>
                      <td className="px-4 py-3 font-mono font-extrabold text-navy">{cp.code}</td>
                      <td className="px-4 py-3 font-bold text-sport">
                        {cp.discount_type === "percent"
                          ? `${Number(cp.discount_value)}%`
                          : formatVND(cp.discount_value)}
                      </td>
                      <td className="px-4 py-3 text-xs">{formatVND(cp.min_order_amount)}</td>
                      <td className="px-4 py-3 text-xs font-semibold">
                        {cp.used_count} / {cp.max_uses}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => handleToggleCoupon(cp)}
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            cp.is_active
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-slate-200 text-slate-600"
                          }`}
                        >
                          {cp.is_active ? "Đang bật" : "Đã tắt"}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() =>
                            setCouponForm({
                              id: cp.id,
                              code: cp.code,
                              discount_type: cp.discount_type,
                              discount_value: Number(cp.discount_value),
                              min_order_amount: Number(cp.min_order_amount),
                              max_uses: cp.max_uses,
                              expires_at: cp.expires_at ? cp.expires_at.slice(0, 16) : "",
                              is_active: cp.is_active,
                            })
                          }
                          className="rounded p-1.5 text-navy hover:bg-slate-100"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteCoupon(cp.id)}
                          className="rounded p-1.5 text-sport hover:bg-rose-50"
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

        {/* ============================================================
            TAB 6: REVIEWS MODERATION
        ============================================================ */}
        {activeTab === "reviews" && (
          <div className="mt-7 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 px-6 py-4">
              <h2 className="font-display text-2xl font-extrabold uppercase text-navy">
                Quản lý đánh giá &amp; bình luận ({reviews.length})
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Sản phẩm</th>
                    <th className="px-4 py-3">Người đánh giá</th>
                    <th className="px-4 py-3">Số sao</th>
                    <th className="px-4 py-3">Bình luận</th>
                    <th className="px-4 py-3">Hiển thị</th>
                    <th className="px-4 py-3 text-right">Kiểm duyệt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {reviews.map((r) => (
                    <tr key={r.id} className={r.is_hidden ? "bg-slate-50 opacity-65" : ""}>
                      <td className="px-4 py-3 text-xs font-bold text-navy">{r.product_name}</td>
                      <td className="px-4 py-3 text-xs">
                        <div className="font-bold">{r.user_name}</div>
                        <div className="text-slate-400">{r.user_email}</div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-0.5 font-bold text-amber-500">
                          {r.rating} <Star className="h-3.5 w-3.5 fill-amber-400" />
                        </span>
                      </td>
                      <td className="max-w-xs px-4 py-3 text-xs text-slate-700">{r.comment}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            r.is_hidden
                              ? "bg-rose-100 text-rose-700"
                              : "bg-emerald-100 text-emerald-700"
                          }`}
                        >
                          {r.is_hidden ? "Đang ẩn" : "Hiển thị"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => handleModerateReview(r)}
                          className="rounded-lg p-1.5 text-navy hover:bg-slate-200"
                          title={r.is_hidden ? "Hiện lại" : "Ẩn bình luận"}
                        >
                          {r.is_hidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                        </button>
                        <button
                          onClick={() => handleDeleteReview(r.id)}
                          className="rounded-lg p-1.5 text-sport hover:bg-rose-50"
                          title="Xóa"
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

        {/* ============================================================
            TAB 7: USERS CRUD + LOCK/UNLOCK
        ============================================================ */}
        {activeTab === "users" && (
          <div className="mt-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && loadAll()}
                  placeholder="Tìm kiếm user theo tên, email... (Enter)"
                  className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs"
                />
              </div>
              <button
                onClick={() => setUserModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-neon px-4 py-2.5 text-xs font-extrabold uppercase text-navy shadow-neon"
              >
                <Plus className="h-4 w-4" /> Thêm người dùng
              </button>
            </div>

            <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Tài khoản</th>
                    <th className="px-4 py-3">Liên hệ</th>
                    <th className="px-4 py-3">Vai trò</th>
                    <th className="px-4 py-3">Trạng thái</th>
                    <th className="px-4 py-3 text-right">Hành động</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="px-4 py-3">
                        <div className="font-bold text-navy">{u.full_name || u.username}</div>
                        <div className="text-xs text-slate-400">@{u.username}</div>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <div>{u.email}</div>
                        <div className="text-slate-400">{u.phone || "—"}</div>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => handleToggleUserRole(u)}
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold uppercase ${
                            u.role === "admin"
                              ? "bg-navy text-neon"
                              : "bg-slate-100 text-slate-700"
                          }`}
                          title="Nhấn để chuyển đổi role"
                        >
                          {u.role}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            u.status === "active"
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-rose-100 text-rose-700"
                          }`}
                        >
                          {u.status === "active" ? "Hoạt động" : "Đã khóa"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => handleToggleUserStatus(u)}
                          className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold ${
                            u.status === "active"
                              ? "bg-rose-50 text-rose-700 hover:bg-rose-600 hover:text-white"
                              : "bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white"
                          }`}
                        >
                          {u.status === "active" ? (
                            <>
                              <Lock className="h-3.5 w-3.5" /> Khóa
                            </>
                          ) : (
                            <>
                              <Unlock className="h-3.5 w-3.5" /> Mở khóa
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {userModalOpen && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4 backdrop-blur-sm">
                <form
                  onSubmit={handleCreateUser}
                  className="w-full max-w-md space-y-3 rounded-2xl bg-white p-6 shadow-2xl"
                >
                  <h3 className="font-display text-2xl font-extrabold uppercase text-navy">
                    Tạo tài khoản mới
                  </h3>
                  <input
                    type="text"
                    required
                    placeholder="Username *"
                    value={newUserForm.username}
                    onChange={(e) => setNewUserForm({ ...newUserForm, username: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                  <input
                    type="email"
                    required
                    placeholder="Email *"
                    value={newUserForm.email}
                    onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                  <input
                    type="password"
                    required
                    minLength={6}
                    placeholder="Mật khẩu *"
                    value={newUserForm.password}
                    onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Họ và tên"
                    value={newUserForm.full_name}
                    onChange={(e) => setNewUserForm({ ...newUserForm, full_name: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={newUserForm.role}
                      onChange={(e) => setNewUserForm({ ...newUserForm, role: e.target.value })}
                      className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold"
                    >
                      <option value="customer">Customer</option>
                      <option value="admin">Admin</option>
                    </select>
                    <select
                      value={newUserForm.status}
                      onChange={(e) => setNewUserForm({ ...newUserForm, status: e.target.value })}
                      className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold"
                    >
                      <option value="active">Active</option>
                      <option value="locked">Locked</option>
                    </select>
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setUserModalOpen(false)}
                      className="rounded-xl border px-4 py-2 text-xs font-bold"
                    >
                      Hủy
                    </button>
                    <button
                      type="submit"
                      className="rounded-xl bg-navy px-5 py-2 text-xs font-extrabold text-neon"
                    >
                      Tạo tài khoản
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modals */}
      {productModalOpen && (
        <ProductFormModal
          product={editingProduct}
          categories={categories}
          brands={brands}
          onClose={() => setProductModalOpen(false)}
          onSaved={loadAll}
        />
      )}

      {invoiceOrder && (
        <InvoicePrintModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />
      )}
    </PageTransition>
  );
}
