import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  User,
  MapPin,
  Package,
  Lock,
  CheckCircle2,
  MailWarning,
  Plus,
  Trash2,
  Edit3,
  Star,
  XCircle,
  Upload,
} from "lucide-react";
import PageTransition from "../components/PageTransition";
import { useAuth } from "../context/AuthContext";
import { addressAPI, authAPI, orderAPI, userAPI } from "../services/api";
import {
  ORDER_STATUS_META,
  ORDER_TIMELINE_STEPS,
  PAYMENT_STATUS_META,
  formatDateTime,
  formatVND,
  resolveImageUrl,
} from "../utils/format";

export default function ProfilePage() {
  const { user, isAuthenticated, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(searchParams.get("tab") || "profile");

  // Profile form
  const [profileForm, setProfileForm] = useState({
    full_name: "",
    phone: "",
    address: "",
    avatar_url: "",
  });
  const [savingProfile, setSavingProfile] = useState(false);

  // Password form
  const [pwForm, setPwForm] = useState({
    current_password: "",
    new_password: "",
    confirm_password: "",
  });
  const [savingPw, setSavingPw] = useState(false);

  // Addresses state
  const [addresses, setAddresses] = useState([]);
  const [addrModalOpen, setAddrModalOpen] = useState(false);
  const [editingAddr, setEditingAddr] = useState(null);
  const [addrForm, setAddrForm] = useState({
    receiver_name: "",
    receiver_phone: "",
    shipping_address: "",
    is_default: false,
  });

  // Orders state
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/auth");
      return;
    }
    if (user) {
      setProfileForm({
        full_name: user.full_name || "",
        phone: user.phone || "",
        address: user.address || "",
        avatar_url: user.avatar_url || "",
      });
    }
  }, [isAuthenticated, user]);

  useEffect(() => {
    const tab = searchParams.get("tab");
    if (tab) setActiveTab(tab);
  }, [searchParams]);

  const loadAddresses = async () => {
    try {
      const { data } = await addressAPI.list();
      setAddresses(data || []);
    } catch {}
  };

  const loadOrders = async () => {
    setLoadingOrders(true);
    try {
      const { data } = await orderAPI.listMine();
      setOrders(data || []);
    } catch {}
    setLoadingOrders(false);
  };

  useEffect(() => {
    if (!isAuthenticated) return;
    loadAddresses();
    loadOrders();
  }, [isAuthenticated]);

  const switchTab = (tab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await userAPI.updateMe(profileForm);
      await refreshProfile();
      toast.success("Đã cập nhật hồ sơ cá nhân!");
    } catch (err) {
      toast.error(err.response?.data?.detail || "Không thể cập nhật hồ sơ.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUploadAvatar = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { data } = await userAPI.uploadAvatar(file);
      setProfileForm((f) => ({ ...f, avatar_url: data.avatar_url || "" }));
      await refreshProfile();
      toast.success("Đã cập nhật ảnh đại diện!");
    } catch (err) {
      toast.error(err.response?.data?.detail || "Upload ảnh đại diện thất bại.");
    }
  };

  const handleResendVerify = async () => {
    try {
      const { data } = await authAPI.resendVerification();
      toast.success(data.message);
    } catch (err) {
      toast.error(err.response?.data?.detail || "Không thể gửi lại email xác thực.");
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwForm.new_password !== pwForm.confirm_password) {
      toast.error("Mật khẩu xác nhận không khớp.");
      return;
    }
    setSavingPw(true);
    try {
      const { data } = await userAPI.changePassword({
        current_password: pwForm.current_password,
        new_password: pwForm.new_password,
      });
      toast.success(data.message);
      setPwForm({ current_password: "", new_password: "", confirm_password: "" });
    } catch (err) {
      toast.error(err.response?.data?.detail || "Đổi mật khẩu thất bại.");
    } finally {
      setSavingPw(false);
    }
  };

  const openAddressModal = (addr = null) => {
    setEditingAddr(addr);
    if (addr) {
      setAddrForm({
        receiver_name: addr.receiver_name,
        receiver_phone: addr.receiver_phone,
        shipping_address: addr.shipping_address,
        is_default: addr.is_default,
      });
    } else {
      setAddrForm({
        receiver_name: user?.full_name || "",
        receiver_phone: user?.phone || "",
        shipping_address: "",
        is_default: addresses.length === 0,
      });
    }
    setAddrModalOpen(true);
  };

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    try {
      if (editingAddr) {
        await addressAPI.update(editingAddr.id, addrForm);
        toast.success("Đã cập nhật địa chỉ!");
      } else {
        await addressAPI.create(addrForm);
        toast.success("Đã thêm địa chỉ mới!");
      }
      setAddrModalOpen(false);
      loadAddresses();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Lưu địa chỉ thất bại.");
    }
  };

  const handleSetDefaultAddress = async (id) => {
    try {
      await addressAPI.setDefault(id);
      toast.success("Đã đặt làm địa chỉ mặc định.");
      loadAddresses();
    } catch {}
  };

  const handleDeleteAddress = async (id) => {
    if (!confirm("Xóa địa chỉ này khỏi sổ địa chỉ?")) return;
    try {
      await addressAPI.remove(id);
      toast.success("Đã xóa địa chỉ.");
      loadAddresses();
    } catch {}
  };

  const handleCancelOrder = async (orderId) => {
    if (!confirm("Bạn chắc chắn muốn hủy đơn hàng này? Tồn kho sẽ được hoàn trả tự động.")) return;
    try {
      await orderAPI.cancelMine(orderId);
      toast.success("Đã hủy đơn hàng thành công!");
      loadOrders();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Không thể hủy đơn hàng.");
    }
  };

  if (!user) return null;

  return (
    <PageTransition>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Header card */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-navy p-6 text-white shadow-sport">
          <div className="flex items-center gap-4">
            {user.avatar_url ? (
              <img
                src={resolveImageUrl(user.avatar_url)}
                alt={user.full_name}
                className="h-16 w-16 rounded-2xl object-cover ring-2 ring-neon"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-neon font-display text-3xl font-extrabold text-navy">
                {(user.full_name || user.username || "U").charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <h1 className="font-display text-3xl font-extrabold uppercase tracking-wide">
                {user.full_name || user.username}
              </h1>
              <p className="text-xs text-slate-300">
                @{user.username} • {user.email}
              </p>
              <div className="mt-1.5 flex items-center gap-2">
                {user.email_verified_at ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Email đã xác thực
                  </span>
                ) : (
                  <button
                    onClick={handleResendVerify}
                    className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-300 hover:bg-amber-500/30"
                  >
                    <MailWarning className="h-3.5 w-3.5" /> Chưa xác thực email (Gửi lại)
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { id: "profile", label: "Hồ sơ", icon: User },
              { id: "addresses", label: `Sổ địa chỉ (${addresses.length})`, icon: MapPin },
              { id: "orders", label: `Đơn hàng (${orders.length})`, icon: Package },
              { id: "password", label: "Đổi mật khẩu", icon: Lock },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => switchTab(t.id)}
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

        {/* TAB 1: PROFILE */}
        {activeTab === "profile" && (
          <div className="mt-6 max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="font-display text-2xl font-extrabold uppercase text-navy">
              Thông tin tài khoản
            </h2>
            <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
              <div className="flex items-center gap-4">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-bold text-navy hover:bg-slate-100">
                  <Upload className="h-4 w-4" />
                  Tải ảnh đại diện mới
                  <input type="file" accept="image/*" onChange={handleUploadAvatar} className="hidden" />
                </label>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold uppercase text-slate-600">Họ và tên</label>
                  <input
                    type="text"
                    value={profileForm.full_name}
                    onChange={(e) => setProfileForm({ ...profileForm, full_name: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-navy focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-slate-600">Số điện thoại</label>
                  <input
                    type="text"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-navy focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-slate-600">Địa chỉ mặc định</label>
                <input
                  type="text"
                  value={profileForm.address}
                  onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-navy focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-slate-600">Avatar URL (tùy chọn)</label>
                <input
                  type="text"
                  value={profileForm.avatar_url}
                  onChange={(e) => setProfileForm({ ...profileForm, avatar_url: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-navy focus:bg-white focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={savingProfile}
                className="rounded-xl bg-navy px-6 py-3 text-xs font-extrabold uppercase tracking-wider text-neon hover:bg-navy-soft disabled:opacity-50"
              >
                {savingProfile ? "Đang lưu..." : "Lưu thay đổi"}
              </button>
            </form>
          </div>
        )}

        {/* TAB 2: ADDRESSES BOOK */}
        {activeTab === "addresses" && (
          <div className="mt-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-extrabold uppercase text-navy">
                Sổ địa chỉ nhận hàng
              </h2>
              <button
                onClick={() => openAddressModal(null)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-navy px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-neon hover:bg-navy-soft"
              >
                <Plus className="h-4 w-4" /> Thêm địa chỉ mới
              </button>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {addresses.length === 0 ? (
                <div className="col-span-full rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                  Bạn chưa lưu địa chỉ nhận hàng nào.
                </div>
              ) : (
                addresses.map((addr) => (
                  <div
                    key={addr.id}
                    className={`rounded-2xl border-2 bg-white p-5 shadow-sm ${
                      addr.is_default ? "border-navy" : "border-slate-200"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-navy">{addr.receiver_name}</span>
                          {addr.is_default && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-neon px-2 py-0.5 text-[10px] font-extrabold text-navy">
                              <Star className="h-3 w-3 fill-navy" /> Mặc định
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs font-medium text-slate-500">
                          {addr.receiver_phone}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => openAddressModal(addr)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-navy"
                          title="Sửa"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteAddress(addr.id)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-sport"
                          title="Xóa"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    <p className="mt-2 text-sm text-slate-700">{addr.shipping_address}</p>
                    {!addr.is_default && (
                      <button
                        onClick={() => handleSetDefaultAddress(addr.id)}
                        className="mt-3 text-xs font-bold text-navy underline hover:text-sport"
                      >
                        Đặt làm địa chỉ mặc định
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>

            {addrModalOpen && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4 backdrop-blur-sm">
                <form
                  onSubmit={handleSaveAddress}
                  className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
                >
                  <h3 className="font-display text-2xl font-extrabold uppercase text-navy">
                    {editingAddr ? "Chỉnh sửa địa chỉ" : "Thêm địa chỉ nhận hàng"}
                  </h3>
                  <div className="mt-4 space-y-3">
                    <div>
                      <label className="text-xs font-bold uppercase text-slate-600">
                        Tên người nhận *
                      </label>
                      <input
                        type="text"
                        required
                        value={addrForm.receiver_name}
                        onChange={(e) =>
                          setAddrForm({ ...addrForm, receiver_name: e.target.value })
                        }
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold uppercase text-slate-600">
                        Số điện thoại *
                      </label>
                      <input
                        type="text"
                        required
                        value={addrForm.receiver_phone}
                        onChange={(e) =>
                          setAddrForm({ ...addrForm, receiver_phone: e.target.value })
                        }
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold uppercase text-slate-600">
                        Địa chỉ chi tiết *
                      </label>
                      <textarea
                        rows={3}
                        required
                        value={addrForm.shipping_address}
                        onChange={(e) =>
                          setAddrForm({ ...addrForm, shipping_address: e.target.value })
                        }
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm"
                      />
                    </div>
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                      <input
                        type="checkbox"
                        checked={addrForm.is_default}
                        onChange={(e) =>
                          setAddrForm({ ...addrForm, is_default: e.target.checked })
                        }
                      />
                      Đặt làm địa chỉ mặc định
                    </label>
                  </div>
                  <div className="mt-5 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setAddrModalOpen(false)}
                      className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-600"
                    >
                      Hủy
                    </button>
                    <button
                      type="submit"
                      className="rounded-xl bg-navy px-5 py-2 text-xs font-extrabold uppercase text-neon"
                    >
                      Lưu địa chỉ
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: ORDERS + TIMELINE + CANCEL */}
        {activeTab === "orders" && (
          <div className="mt-6 space-y-5">
            {loadingOrders ? (
              <p className="text-sm text-slate-500">Đang tải lịch sử đơn hàng...</p>
            ) : orders.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
                Bạn chưa có đơn hàng nào tại SmashPro.
              </div>
            ) : (
              orders.map((order) => {
                const stMeta = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.pending;
                const latestPay = order.payments?.[0];
                const payMeta =
                  PAYMENT_STATUS_META[latestPay?.status] || PAYMENT_STATUS_META.pending;

                return (
                  <div
                    key={order.id}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                  >
                    {/* Order Header */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 px-5 py-3.5">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="font-mono text-sm font-extrabold text-navy">
                          {order.order_code}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${stMeta.color}`}
                        >
                          {stMeta.label}
                        </span>
                        {latestPay && (
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${payMeta.color}`}
                          >
                            {latestPay.method.toUpperCase()} • {payMeta.label}
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-slate-500">
                        {formatDateTime(order.created_at)}
                      </span>
                    </div>

                    {/* Visual Order Timeline */}
                    <div className="border-b border-slate-100 px-5 py-4">
                      {order.status === "cancelled" ? (
                        <div className="inline-flex items-center gap-2 text-xs font-bold text-rose-600">
                          <XCircle className="h-4 w-4" />
                          Đơn hàng đã bị hủy — tồn kho sản phẩm đã được hoàn lại.
                        </div>
                      ) : (
                        <div className="grid grid-cols-4 gap-2">
                          {ORDER_TIMELINE_STEPS.map((step, idx) => {
                            const reached = idx <= stMeta.stepIndex;
                            return (
                              <div key={step.key} className="flex flex-col items-center">
                                <div className="flex w-full items-center">
                                  <div
                                    className={`h-1 flex-1 ${
                                      idx === 0
                                        ? "bg-transparent"
                                        : reached
                                        ? "bg-neon-dark"
                                        : "bg-slate-200"
                                    }`}
                                  />
                                  <div
                                    className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-extrabold ${
                                      reached
                                        ? "bg-navy text-neon"
                                        : "bg-slate-200 text-slate-500"
                                    }`}
                                  >
                                    {idx + 1}
                                  </div>
                                  <div
                                    className={`h-1 flex-1 ${
                                      idx === ORDER_TIMELINE_STEPS.length - 1
                                        ? "bg-transparent"
                                        : idx < stMeta.stepIndex
                                        ? "bg-neon-dark"
                                        : "bg-slate-200"
                                    }`}
                                  />
                                </div>
                                <span
                                  className={`mt-1.5 text-[11px] font-bold ${
                                    reached ? "text-navy" : "text-slate-400"
                                  }`}
                                >
                                  {step.label}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Items & Totals */}
                    <div className="p-5">
                      <ul className="divide-y divide-slate-100">
                        {order.items.map((it) => (
                          <li
                            key={it.id}
                            className="flex items-center justify-between py-2 text-sm"
                          >
                            <div>
                              <span className="font-bold text-navy">{it.product_name}</span>
                              <span className="ml-2 rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                                {it.variant_name}
                              </span>
                              <span className="ml-2 text-xs text-slate-500">× {it.quantity}</span>
                            </div>
                            <span className="font-bold text-navy">{formatVND(it.subtotal)}</span>
                          </li>
                        ))}
                      </ul>

                      <div className="mt-4 flex flex-wrap items-end justify-between gap-4 border-t border-slate-100 pt-4">
                        <div className="text-xs text-slate-600">
                          <div>
                            <strong>Người nhận:</strong> {order.receiver_name} ({order.receiver_phone})
                          </div>
                          <div>
                            <strong>Địa chỉ:</strong> {order.shipping_address}
                          </div>
                          {order.note && (
                            <div>
                              <strong>Ghi chú:</strong> {order.note}
                            </div>
                          )}
                        </div>

                        <div className="text-right">
                          <div className="text-xs text-slate-500">
                            Ship: {formatVND(order.shipping_fee)} • Giảm:{" "}
                            -{formatVND(order.discount_amount)}
                          </div>
                          <div className="text-lg font-extrabold text-sport">
                            Tổng: {formatVND(order.total_amount)}
                          </div>
                          {order.status === "pending" && (
                            <button
                              onClick={() => handleCancelOrder(order.id)}
                              className="mt-2 rounded-lg border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-600 hover:text-white"
                            >
                              Hủy đơn hàng
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 4: CHANGE PASSWORD */}
        {activeTab === "password" && (
          <div className="mt-6 max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="font-display text-2xl font-extrabold uppercase text-navy">
              Đổi mật khẩu
            </h2>
            <form onSubmit={handleChangePassword} className="mt-4 space-y-4">
              <div>
                <label className="text-xs font-bold uppercase text-slate-600">
                  Mật khẩu hiện tại
                </label>
                <input
                  type="password"
                  required
                  value={pwForm.current_password}
                  onChange={(e) => setPwForm({ ...pwForm, current_password: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-slate-600">Mật khẩu mới</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={pwForm.new_password}
                  onChange={(e) => setPwForm({ ...pwForm, new_password: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-slate-600">
                  Xác nhận mật khẩu mới
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={pwForm.confirm_password}
                  onChange={(e) => setPwForm({ ...pwForm, confirm_password: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={savingPw}
                className="w-full rounded-xl bg-navy py-3 text-xs font-extrabold uppercase tracking-wider text-neon hover:bg-navy-soft disabled:opacity-50"
              >
                {savingPw ? "Đang xử lý..." : "Cập nhật mật khẩu"}
              </button>
            </form>
          </div>
        )}
      </div>
    </PageTransition>
  );
}
