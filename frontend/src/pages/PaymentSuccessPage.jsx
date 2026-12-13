import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { CheckCircle2, Mail, Package } from "lucide-react";
import PageTransition from "../components/PageTransition";
import { paymentAPI } from "../services/api";
import { useCart } from "../context/CartContext";
import { formatVND } from "../utils/format";

export default function PaymentSuccessPage() {
  const [params] = useSearchParams();
  const { fetchCart } = useCart();
  const [state, setState] = useState({ loading: true, data: null, error: null });

  useEffect(() => {
    const sessionId = params.get("session_id");
    if (!sessionId) {
      setState({ loading: false, data: null, error: "Thiếu mã phiên thanh toán Stripe." });
      return;
    }

    paymentAPI
      .verifySession(sessionId)
      .then(({ data }) => {
        setState({ loading: false, data, error: null });
        fetchCart();
      })
      .catch((err) => {
        setState({
          loading: false,
          data: null,
          error: err.response?.data?.detail || "Không thể xác minh trạng thái thanh toán.",
        });
      });
  }, [params, fetchCart]);

  return (
    <PageTransition>
      <div className="mx-auto max-w-xl px-6 py-20 text-center">
        {state.loading ? (
          <div className="rounded-3xl border border-noir/10 bg-white p-12 shadow-luxury">
            <div className="mx-auto h-12 w-12 animate-spin rounded-full border-2 border-gold border-t-transparent" />
            <p className="mt-5 font-serif text-xl text-noir">
              Đang xác nhận giao dịch với Stripe...
            </p>
          </div>
        ) : state.error ? (
          <div className="rounded-3xl border border-rose-200 bg-white p-10 shadow-sm">
            <h1 className="font-serif text-2xl font-bold text-rose-700">
              Chưa thể xác minh thanh toán
            </h1>
            <p className="mt-2 text-sm text-noir/65">{state.error}</p>
            <Link
              to="/profile"
              className="mt-6 inline-block rounded-full bg-noir px-7 py-3 text-xs font-semibold text-gold"
            >
              Xem lịch sử đơn hàng
            </Link>
          </div>
        ) : (
          <motion.div
            initial={{ scale: 0.94, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="rounded-3xl border border-gold/30 bg-white p-10 shadow-luxury"
          >
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <p className="mt-5 text-xs font-semibold tracking-[0.22em] text-leather uppercase">
              Thanh toán thành công
            </p>
            <h1 className="mt-2 font-serif text-3xl font-bold text-noir">
              Cảm ơn bạn đã đặt hàng!
            </h1>

            <div className="mt-6 space-y-2 rounded-2xl bg-cream p-5 text-left text-xs">
              <div className="flex justify-between">
                <span className="text-noir/60">Mã đơn hàng:</span>
                <span className="font-bold text-noir">{state.data.order_code}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-noir/60">Trạng thái:</span>
                <span className="font-bold text-emerald-700">{state.data.status}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-noir/60">Tổng thanh toán:</span>
                <span className="font-bold text-leather">
                  {formatVND(state.data.total_amount)}
                </span>
              </div>
            </div>

            <p className="mt-5 flex items-center justify-center gap-2 text-xs text-noir/65">
              <Mail className="h-4 w-4 text-leather" />
              Email xác nhận đơn hàng đã được gửi qua Mailtrap tới hộp thư của bạn.
            </p>

            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                to="/profile"
                className="inline-flex items-center gap-2 rounded-full bg-noir px-6 py-3 text-xs font-semibold tracking-wider text-gold"
              >
                <Package className="h-4 w-4" /> THEO DÕI ĐƠN HÀNG
              </Link>
              <Link
                to="/shop"
                className="rounded-full border border-noir/20 px-6 py-3 text-xs font-semibold text-noir hover:border-leather"
              >
                Tiếp tục mua sắm
              </Link>
            </div>
          </motion.div>
        )}
      </div>
    </PageTransition>
  );
}
