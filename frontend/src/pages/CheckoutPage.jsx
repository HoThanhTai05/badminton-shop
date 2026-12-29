import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  CreditCard,
  Truck,
  Tag,
  MapPin,
  CheckCircle2,
  ShieldCheck,
  X,
} from "lucide-react";
import PageTransition from "../components/PageTransition";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { addressAPI, couponAPI, orderAPI, paymentAPI } from "../services/api";
import { formatVND, resolveImageUrl } from "../utils/format";

const FREE_SHIP_THRESHOLD = 1500000;
const STANDARD_SHIP_FEE = 30000;

export default function CheckoutPage() {
  const { user, isAuthenticated } = useAuth();
  const { cart, fetchCart } = useCart();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddrId, setSelectedAddrId] = useState(null);
  const [form, setForm] = useState({
    receiver_name: "",
    receiver_phone: "",
    shipping_address: "",
    note: "",
  });

  const [paymentMethod, setPaymentMethod] = useState("cod"); // cod | stripe
  const [publicCoupons, setPublicCoupons] = useState([]);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [validatingCoupon, setValidatingCoupon] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const subtotal = Number(cart.total_amount || 0);
  const shippingFee = subtotal >= FREE_SHIP_THRESHOLD || subtotal === 0 ? 0 : STANDARD_SHIP_FEE;
  const discountAmount = appliedCoupon ? Number(appliedCoupon.discount_amount || 0) : 0;
  const finalTotal = Math.max(0, subtotal + shippingFee - discountAmount);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/auth");
      return;
    }
    fetchCart();

    Promise.all([addressAPI.list(), couponAPI.listPublic()])
      .then(([addrRes, cpRes]) => {
        const list = addrRes.data || [];
        setAddresses(list);
        setPublicCoupons(cpRes.data || []);

        const def = list.find((a) => a.is_default) || list[0];
        if (def) {
          setSelectedAddrId(def.id);
          setForm((f) => ({
            ...f,
            receiver_name: def.receiver_name,
            receiver_phone: def.receiver_phone,
            shipping_address: def.shipping_address,
          }));
        } else if (user) {
          setForm((f) => ({
            ...f,
            receiver_name: user.full_name || user.username || "",
            receiver_phone: user.phone || "",
            shipping_address: user.address || "",
          }));
        }
      })
      .catch(() => {});
  }, [isAuthenticated]);

  const pickAddress = (addr) => {
    setSelectedAddrId(addr.id);
    setForm((f) => ({
      ...f,
      receiver_name: addr.receiver_name,
      receiver_phone: addr.receiver_phone,
      shipping_address: addr.shipping_address,
    }));
  };

  const applyCoupon = async (codeToTry) => {
    const clean = (codeToTry ?? couponInput).trim().toUpperCase();
    if (!clean) return;
    setValidatingCoupon(true);
    try {
      const { data } = await couponAPI.validate(clean, subtotal);
      setAppliedCoupon(data);
      setCouponInput(data.code);
      toast.success(data.message);
    } catch (err) {
      setAppliedCoupon(null);
      toast.error(err.response?.data?.detail || "Mã giảm giá không hợp lệ.");
    } finally {
      setValidatingCoupon(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (cart.items.length === 0) {
      toast.error("Giỏ hàng của bạn đang trống.");
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        receiver_name: form.receiver_name,
        receiver_phone: form.receiver_phone,
        shipping_address: form.shipping_address,
        note: form.note || null,
        coupon_code: appliedCoupon ? appliedCoupon.code : null,
      };

      if (paymentMethod === "stripe") {
        const { data } = await paymentAPI.createCheckoutSession(payload);
        await fetchCart();
        window.location.href = data.checkout_url;
      } else {
        const { data } = await orderAPI.createFromCart({
          ...payload,
          payment_method: "cod",
        });
        await fetchCart();
        toast.success(
          `Đặt hàng thành công (${data.order_code})! Hóa đơn điện tử đã được gửi qua email.`
        );
        navigate("/profile?tab=orders");
      }
    } catch (err) {
      toast.error(err.response?.data?.detail || "Không thể đặt hàng. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  };

  if (cart.items.length === 0) {
    return (
      <PageTransition>
        <div className="mx-auto max-w-2xl px-4 py-20 text-center">
          <h1 className="font-display text-4xl font-extrabold uppercase text-navy">
            Giỏ hàng trống
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Hãy thêm vợt, giày hoặc phụ kiện cầu lông vào giỏ hàng trước khi thanh toán.
          </p>
          <Link
            to="/shop"
            className="mt-6 inline-block rounded-xl bg-navy px-6 py-3 text-xs font-extrabold uppercase tracking-wider text-neon"
          >
            Quay lại cửa hàng
          </Link>
        </div>
      </PageTransition>
    );
  }

  return (
    <PageTransition>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <h1 className="font-display text-4xl font-extrabold uppercase text-navy">
          Thanh toán &amp; Đặt hàng
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Hoàn tất thông tin giao hàng, áp dụng mã khuyến mãi và chọn phương thức thanh toán.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 grid gap-8 lg:grid-cols-12">
          {/* Left column: Address + Form + Payment Method */}
          <div className="space-y-6 lg:col-span-7">
            {/* Saved addresses selector */}
            {addresses.length > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-extrabold text-navy">
                    <MapPin className="h-4 w-4 text-sport" />
                    <span>Chọn nhanh từ Sổ địa chỉ</span>
                  </div>
                  <Link
                    to="/profile?tab=addresses"
                    className="text-xs font-bold text-sport hover:underline"
                  >
                    Quản lý địa chỉ
                  </Link>
                </div>
                <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  {addresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => pickAddress(addr)}
                      className={`rounded-xl border-2 p-3 text-left text-xs transition ${
                        selectedAddrId === addr.id
                          ? "border-navy bg-slate-50"
                          : "border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-center justify-between font-bold text-navy">
                        <span>{addr.receiver_name}</span>
                        {addr.is_default && (
                          <span className="rounded bg-neon/40 px-1.5 py-0.5 text-[10px] font-extrabold text-navy">
                            Mặc định
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-slate-500">{addr.receiver_phone}</div>
                      <div className="mt-1 line-clamp-2 text-slate-600">
                        {addr.shipping_address}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Shipping info form */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="font-display text-2xl font-extrabold uppercase text-navy">
                1. Thông tin người nhận
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold uppercase text-slate-600">
                    Họ tên người nhận *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.receiver_name}
                    onChange={(e) => setForm({ ...form, receiver_name: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-navy focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-slate-600">
                    Số điện thoại *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.receiver_phone}
                    onChange={(e) => setForm({ ...form, receiver_phone: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-navy focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-bold uppercase text-slate-600">
                    Địa chỉ giao hàng *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.shipping_address}
                    onChange={(e) => setForm({ ...form, shipping_address: e.target.value })}
                    placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành phố"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-navy focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-bold uppercase text-slate-600">
                    Ghi chú (VD: Đan cước Exbolt 65 mức 11kg, giao giờ hành chính...)
                  </label>
                  <textarea
                    rows={2}
                    value={form.note}
                    onChange={(e) => setForm({ ...form, note: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-navy focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Payment Method */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="font-display text-2xl font-extrabold uppercase text-navy">
                2. Phương thức thanh toán
              </h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border-2 p-4 transition ${
                    paymentMethod === "cod"
                      ? "border-navy bg-slate-50"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <input
                    type="radio"
                    name="payment_method"
                    checked={paymentMethod === "cod"}
                    onChange={() => setPaymentMethod("cod")}
                    className="mt-1"
                  />
                  <div>
                    <div className="flex items-center gap-1.5 text-sm font-extrabold text-navy">
                      <Truck className="h-4 w-4 text-emerald-600" />
                      Thanh toán khi nhận hàng (COD)
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Kiểm tra vợt/giày nguyên vẹn trước khi thanh toán tiền mặt.
                    </p>
                  </div>
                </label>

                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border-2 p-4 transition ${
                    paymentMethod === "stripe"
                      ? "border-navy bg-slate-50"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <input
                    type="radio"
                    name="payment_method"
                    checked={paymentMethod === "stripe"}
                    onChange={() => setPaymentMethod("stripe")}
                    className="mt-1"
                  />
                  <div>
                    <div className="flex items-center gap-1.5 text-sm font-extrabold text-navy">
                      <CreditCard className="h-4 w-4 text-indigo-600" />
                      Thẻ quốc tế (Stripe Checkout)
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Visa / Mastercard bảo mật quốc tế, xác nhận đơn tự động.
                    </p>
                  </div>
                </label>
              </div>
            </div>
          </div>

          {/* Right column: Summary + Coupon */}
          <div className="lg:col-span-5">
            <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-6 shadow-sport">
              <h2 className="font-display text-2xl font-extrabold uppercase text-navy">
                Đơn hàng của bạn ({cart.total_items})
              </h2>

              <ul className="mt-4 max-h-64 space-y-3 overflow-y-auto pr-1">
                {cart.items.map((item) => (
                  <li key={item.id} className="flex items-center gap-3">
                    <img
                      src={resolveImageUrl(item.image_url)}
                      alt={item.product_name}
                      className="h-14 w-14 rounded-lg object-cover ring-1 ring-slate-200"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-navy">{item.product_name}</p>
                      <p className="text-[11px] text-slate-500">
                        {item.variant_name} × {item.quantity}
                      </p>
                    </div>
                    <div className="text-xs font-extrabold text-navy">
                      {formatVND(item.subtotal)}
                    </div>
                  </li>
                ))}
              </ul>

              {/* Coupon box */}
              <div className="mt-5 border-t border-slate-200 pt-4">
                <label className="flex items-center gap-1.5 text-xs font-extrabold uppercase text-slate-600">
                  <Tag className="h-3.5 w-3.5 text-sport" /> Mã giảm giá
                </label>
                <div className="mt-2 flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Nhập mã (VD: CAULONG10)"
                    className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs font-bold uppercase focus:border-navy focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={validatingCoupon || !couponInput.trim()}
                    onClick={() => applyCoupon()}
                    className="rounded-xl bg-navy px-4 py-2 text-xs font-extrabold text-neon hover:bg-navy-soft disabled:opacity-40"
                  >
                    {validatingCoupon ? "..." : "Áp dụng"}
                  </button>
                </div>

                {appliedCoupon && (
                  <div className="mt-2 flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                    <span className="inline-flex items-center gap-1 font-bold">
                      <CheckCircle2 className="h-4 w-4" />
                      {appliedCoupon.code}: -{formatVND(appliedCoupon.discount_amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedCoupon(null);
                        setCouponInput("");
                      }}
                      className="text-emerald-700 hover:text-rose-600"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                )}

                {publicCoupons.length > 0 && !appliedCoupon && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {publicCoupons.map((cp) => (
                      <button
                        key={cp.id}
                        type="button"
                        onClick={() => applyCoupon(cp.code)}
                        className="rounded-md border border-dashed border-navy/30 bg-slate-50 px-2 py-1 font-mono text-[11px] font-bold text-navy hover:bg-neon/30"
                      >
                        {cp.code}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Totals */}
              <div className="mt-5 space-y-2 border-t border-slate-200 pt-4 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Tạm tính</span>
                  <span>{formatVND(subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Phí vận chuyển</span>
                  <span className={shippingFee === 0 ? "font-bold text-emerald-600" : ""}>
                    {shippingFee === 0 ? "Miễn phí" : formatVND(shippingFee)}
                  </span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between font-semibold text-emerald-600">
                    <span>Giảm giá ({appliedCoupon?.code})</span>
                    <span>-{formatVND(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-slate-200 pt-3 text-lg font-extrabold text-navy">
                  <span>Tổng thanh toán</span>
                  <span className="text-sport">{formatVND(finalTotal)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-5 w-full rounded-xl bg-neon py-3.5 text-sm font-extrabold uppercase tracking-wider text-navy shadow-neon transition hover:bg-neon-dark disabled:opacity-50"
              >
                {submitting
                  ? "Đang xử lý đơn hàng..."
                  : paymentMethod === "stripe"
                  ? "Thanh toán qua Stripe"
                  : "Xác nhận đặt hàng (COD)"}
              </button>

              <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Hóa đơn điện tử tự động gửi về email của bạn.
              </p>
            </div>
          </div>
        </form>
      </div>
    </PageTransition>
  );
}
