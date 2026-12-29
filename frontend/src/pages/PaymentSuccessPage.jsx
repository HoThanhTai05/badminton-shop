import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, Loader2, ArrowRight, AlertCircle } from "lucide-react";
import PageTransition from "../components/PageTransition";
import { paymentAPI } from "../services/api";
import { useCart } from "../context/CartContext";
import { formatVND } from "../utils/format";

export default function PaymentSuccessPage() {
  const [params] = useSearchParams();
  const sessionId = params.get("session_id");
  const { fetchCart } = useCart();

  const [state, setState] = useState({ loading: true, data: null, error: "" });

  useEffect(() => {
    if (!sessionId) {
      setState({ loading: false, data: null, error: "Không tìm thấy mã phiên thanh toán." });
      return;
    }
    paymentAPI
      .verifySession(sessionId)
      .then(({ data }) => {
        setState({ loading: false, data, error: "" });
        fetchCart();
      })
      .catch((err) => {
        setState({
          loading: false,
          data: null,
          error: err.response?.data?.detail || "Không thể xác minh giao dịch Stripe.",
        });
      });
  }, [sessionId]);

  return (
    <PageTransition>
      <div className="mx-auto flex min-h-[72vh] max-w-lg flex-col items-center justify-center px-4 py-12 text-center">
        <div className="w-full rounded-3xl border border-slate-200 bg-white p-8 shadow-sport">
          {state.loading ? (
            <>
              <Loader2 className="mx-auto h-12 w-12 animate-spin text-navy" />
              <p className="mt-4 text-sm font-semibold text-slate-600">
                Đang xác minh thanh toán Stripe...
              </p>
            </>
          ) : state.error ? (
            <>
              <AlertCircle className="mx-auto h-14 w-14 text-sport" />
              <h1 className="mt-4 font-display text-3xl font-extrabold uppercase text-navy">
                Chưa thể xác minh
              </h1>
              <p className="mt-2 text-sm text-slate-600">{state.error}</p>
            </>
          ) : (
            <>
              <CheckCircle2 className="mx-auto h-16 w-16 text-emerald-500" />
              <h1 className="mt-4 font-display text-4xl font-extrabold uppercase text-navy">
                Thanh toán thành công!
              </h1>
              <p className="mt-2 text-sm text-slate-600">
                Mã đơn hàng:{" "}
                <strong className="font-mono text-navy">{state.data.order_code}</strong>
              </p>
              <div className="mt-4 rounded-2xl bg-slate-50 p-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">Tổng thanh toán:</span>
                  <strong className="text-sport">{formatVND(state.data.total_amount)}</strong>
                </div>
                <div className="mt-1 flex justify-between">
                  <span className="text-slate-500">Trạng thái đơn:</span>
                  <strong className="uppercase text-emerald-600">{state.data.order_status}</strong>
                </div>
              </div>
              <p className="mt-3 text-xs text-slate-500">
                Hóa đơn điện tử đã được gửi tới email đăng ký của bạn.
              </p>
            </>
          )}

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to="/profile?tab=orders"
              className="inline-flex items-center gap-1.5 rounded-xl bg-navy px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-neon"
            >
              Xem đơn hàng <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/shop"
              className="rounded-xl border border-slate-300 px-5 py-3 text-xs font-bold text-navy hover:bg-slate-50"
            >
              Tiếp tục mua sắm
            </Link>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
