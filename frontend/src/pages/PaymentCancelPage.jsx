import { Link } from "react-router-dom";
import { XCircle } from "lucide-react";
import PageTransition from "../components/PageTransition";

export default function PaymentCancelPage() {
  return (
    <PageTransition>
      <div className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-4 py-12 text-center">
        <div className="w-full rounded-3xl border border-slate-200 bg-white p-8 shadow-sport">
          <XCircle className="mx-auto h-14 w-14 text-sport" />
          <h1 className="mt-4 font-display text-3xl font-extrabold uppercase text-navy">
            Đã hủy thanh toán
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Phiên thanh toán Stripe đã bị hủy. Bạn có thể kiểm tra lại đơn hàng hoặc hủy đơn trong
            trang hồ sơ cá nhân.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              to="/profile?tab=orders"
              className="rounded-xl bg-navy px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-neon"
            >
              Đơn hàng của tôi
            </Link>
            <Link
              to="/shop"
              className="rounded-xl border border-slate-300 px-5 py-2.5 text-xs font-bold text-navy"
            >
              Về cửa hàng
            </Link>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
