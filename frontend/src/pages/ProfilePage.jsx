import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { User, Package, Save } from "lucide-react";
import PageTransition from "../components/PageTransition";
import { useAuth } from "../context/AuthContext";
import { orderAPI, userAPI } from "../services/api";
import { formatVND, ORDER_STATUS_META, resolveImageUrl } from "../utils/format";

export default function ProfilePage() {
  const { user, isAuthenticated, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    full_name: "",
    phone: "",
    address: "",
  });

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/auth");
      return;
    }
    if (user) {
      setForm({
        full_name: user.full_name || "",
        phone: user.phone || "",
        address: user.address || "",
      });
    }
    orderAPI.listMine().then(({ data }) => setOrders(data || []));
  }, [isAuthenticated, user, navigate]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await userAPI.updateMe(form);
      await refreshProfile();
      toast.success("Đã cập nhật thông tin cá nhân.");
    } catch {
      toast.error("Không thể cập nhật thông tin.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageTransition>
      <div className="mx-auto max-w-6xl px-6 py-12">
        <h1 className="font-serif text-3xl font-bold text-noir sm:text-4xl">
          Tài Khoản &amp; Lịch Sử Đơn Hàng
        </h1>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Profile Form */}
          <form
            onSubmit={handleSaveProfile}
            className="h-fit space-y-4 rounded-3xl border border-noir/10 bg-white p-6 shadow-sm lg:col-span-4"
          >
            <div className="flex items-center gap-2 border-b border-noir/10 pb-3">
              <User className="h-5 w-5 text-leather" />
              <h2 className="font-serif text-lg font-semibold">Thông tin cá nhân</h2>
            </div>

            <div className="text-xs text-noir/60">
              Email: <strong className="text-noir">{user?.email}</strong>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-noir/70">
                Họ và tên
              </label>
              <input
                type="text"
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="w-full rounded-xl border border-noir/15 bg-cream px-3.5 py-2.5 text-xs outline-none focus:border-gold"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-noir/70">
                Số điện thoại
              </label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-xl border border-noir/15 bg-cream px-3.5 py-2.5 text-xs outline-none focus:border-gold"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-noir/70">
                Địa chỉ giao hàng mặc định
              </label>
              <textarea
                rows={3}
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full rounded-xl border border-noir/15 bg-cream px-3.5 py-2.5 text-xs outline-none focus:border-gold"
              />
            </div>

            <motion.button
              whileTap={{ scale: 0.96 }}
              disabled={saving}
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-noir py-3 text-xs font-bold tracking-wider text-gold"
            >
              <Save className="h-4 w-4" />
              {saving ? "ĐANG LƯU..." : "LƯU THAY ĐỔI"}
            </motion.button>
          </form>

          {/* Orders History */}
          <div className="space-y-4 lg:col-span-8">
            <div className="flex items-center gap-2">
              <Package className="h-5 w-5 text-leather" />
              <h2 className="font-serif text-xl font-semibold text-noir">
                Đơn hàng đã mua ({orders.length})
              </h2>
            </div>

            {orders.length === 0 ? (
              <div className="rounded-3xl border border-noir/10 bg-white p-12 text-center text-sm text-noir/55">
                Bạn chưa có đơn hàng nào tại Atelier Noir.
              </div>
            ) : (
              orders.map((order) => {
                const badge = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.Pending;
                return (
                  <div
                    key={order.id}
                    className="rounded-2xl border border-noir/10 bg-white p-5 shadow-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-noir/10 pb-3">
                      <div>
                        <p className="text-xs font-bold text-noir">{order.order_code}</p>
                        <p className="text-[11px] text-noir/50">
                          {new Date(order.created_at).toLocaleString("vi-VN")}
                        </p>
                      </div>
                      <span
                        className={`rounded-full border px-3 py-1 text-[11px] font-semibold ${badge.color}`}
                      >
                        {badge.label}
                      </span>
                    </div>

                    <ul className="mt-3 space-y-2.5">
                      {order.items?.map((item) => (
                        <li key={item.id} className="flex items-center gap-3 text-xs">
                          <img
                            src={resolveImageUrl(item.product_image)}
                            alt={item.product_name}
                            className="h-12 w-12 rounded-lg object-cover"
                          />
                          <div className="flex-1">
                            <p className="font-semibold text-noir">{item.product_name}</p>
                            <p className="text-[11px] text-noir/55">
                              SL: {item.quantity} × {formatVND(item.unit_price)}
                            </p>
                          </div>
                          <span className="font-bold text-noir">
                            {formatVND(item.subtotal)}
                          </span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-4 flex items-center justify-between border-t border-noir/10 pt-3 text-xs">
                      <span className="text-noir/60">
                        Giao tới: {order.shipping_address}
                      </span>
                      <span className="font-serif text-base font-bold text-leather">
                        {formatVND(order.total_amount)}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
