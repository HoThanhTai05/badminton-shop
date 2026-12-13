import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { CreditCard, Lock, MapPin } from "lucide-react";
import PageTransition from "../components/PageTransition";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { paymentAPI } from "../services/api";
import { formatVND, resolveImageUrl } from "../utils/format";

export default function CheckoutPage() {
  const { user, isAuthenticated } = useAuth();
  const { cart } = useCart();
  const navigate = useNavigate();

  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    shipping_name: "",
    shipping_phone: "",
    shipping_address: "",
    note: "",
  });

  useEffect(() => {
    if (!isAuthenticated) {
      toast.error("Vui lòng đăng nhập để tiến hành thanh toán.");
      navigate("/auth");
      return;
    }
    if (user) {
      setForm((prev) => ({
        ...prev,
        shipping_name: prev.shipping_name || user.full_name || user.username || "",
        shipping_phone: prev.shipping_phone || user.phone || "",
        shipping_address: prev.shipping_address || user.address || "",
      }));
    }
  }, [isAuthenticated, user, navigate]);

  const handleStripeCheckout = async (e) => {
    e.preventDefault();
    if (!cart.items?.length) {
      toast.error("Giỏ hàng của bạn đang trống.");
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await paymentAPI.createCheckoutSession(form);
      if (data.checkout_url) {
        window.location.href = data.checkout_url;
      } else {
        toast.error("Không nhận được đường dẫn thanh toán Stripe.");
      }
    } catch (err) {
      toast.error(
        err.response?.data?.detail ||
          "Không thể khởi tạo Stripe Checkout. Vui lòng kiểm tra STRIPE_SECRET_KEY."
      );
      setSubmitting(false);
    }
  };

  return (
    <PageTransition>
      <div className="mx-auto max-w-6xl px-6 py-12">
        <p className="text-xs font-semibold tracking-[0.25em] text-leather uppercase">
          Stripe Secure Checkout
        </p>
        <h1 className="mt-2 font-serif text-3xl font-bold text-noir sm:text-4xl">
          Hoàn Tất Đơn Hàng
        </h1>

        <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Shipping Info */}
          <form
            onSubmit={handleStripeCheckout}
            className="space-y-5 rounded-3xl border border-noir/10 bg-white p-7 shadow-sm lg:col-span-7"
          >
            <div className="flex items-center gap-2 border-b border-noir/10 pb-4">
              <MapPin className="h-5 w-5 text-leather" />
              <h2 className="font-serif text-xl font-semibold text-noir">
                Thông tin giao hàng
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-noir/70">
                  Họ và tên người nhận *
                </label>
                <input
                  required
                  type="text"
                  value={form.shipping_name}
                  onChange={(e) => setForm({ ...form, shipping_name: e.target.value })}
                  className="w-full rounded-xl border border-noir/15 bg-cream px-4 py-3 text-xs outline-none focus:border-gold"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-noir/70">
                  Số điện thoại *
                </label>
                <input
                  required
                  type="text"
                  value={form.shipping_phone}
                  onChange={(e) => setForm({ ...form, shipping_phone: e.target.value })}
                  className="w-full rounded-xl border border-noir/15 bg-cream px-4 py-3 text-xs outline-none focus:border-gold"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-noir/70">
                Địa chỉ nhận hàng chi tiết *
              </label>
              <textarea
                required
                rows={3}
                value={form.shipping_address}
                onChange={(e) => setForm({ ...form, shipping_address: e.target.value })}
                placeholder="Số nhà, tên đường, phường/xã, quận/huyện, tỉnh/thành phố"
                className="w-full rounded-xl border border-noir/15 bg-cream px-4 py-3 text-xs outline-none focus:border-gold"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-noir/70">
                Ghi chú giao hàng / Thiệp quà tặng (tùy chọn)
              </label>
              <input
                type="text"
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
                placeholder="Ví dụ: Gói quà tặng sinh nhật, giao giờ hành chính..."
                className="w-full rounded-xl border border-noir/15 bg-cream px-4 py-3 text-xs outline-none focus:border-gold"
              />
            </div>

            <motion.button
              whileTap={{ scale: 0.97 }}
              disabled={submitting || !cart.items?.length}
              type="submit"
              className="mt-4 flex w-full items-center justify-center gap-2.5 rounded-xl bg-noir py-4 text-xs font-bold tracking-[0.16em] text-gold shadow-gold transition hover:bg-noir-soft disabled:opacity-50"
            >
              <CreditCard className="h-4 w-4" />
              {submitting
                ? "ĐANG CHUYỂN HƯỚNG TỚI STRIPE..."
                : `THANH TOÁN ${formatVND(cart.total_amount)} QUA STRIPE`}
            </motion.button>

            <p className="flex items-center justify-center gap-1.5 text-[11px] text-noir/50">
              <Lock className="h-3.5 w-3.5 text-leather" />
              Giao dịch được mã hóa và xử lý trực tiếp trên cổng Stripe Test Mode.
            </p>
          </form>

          {/* Order Summary */}
          <div className="h-fit rounded-3xl border border-noir/10 bg-cream-warm p-7 lg:col-span-5">
            <h2 className="font-serif text-xl font-semibold text-noir">
              Tóm tắt đơn hàng ({cart.total_items || 0})
            </h2>

            <ul className="mt-5 space-y-4">
              {cart.items?.map((item) => (
                <li key={item.id} className="flex items-center gap-3.5">
                  <img
                    src={resolveImageUrl(item.product.image_url)}
                    alt={item.product.name}
                    className="h-16 w-14 rounded-lg object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-noir">
                      {item.product.name}
                    </p>
                    <p className="text-[11px] text-noir/55">
                      SL: {item.quantity} × {formatVND(item.product.price)}
                    </p>
                  </div>
                  <span className="text-xs font-bold text-noir">
                    {formatVND(item.subtotal)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-6 space-y-2 border-t border-noir/10 pt-4 text-xs">
              <div className="flex justify-between text-noir/65">
                <span>Phí vận chuyển</span>
                <span className="font-semibold text-emerald-700">Miễn phí</span>
              </div>
              <div className="flex justify-between pt-2 text-base font-bold text-noir">
                <span>Tổng cộng</span>
                <span className="font-serif text-xl text-leather">
                  {formatVND(cart.total_amount)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
