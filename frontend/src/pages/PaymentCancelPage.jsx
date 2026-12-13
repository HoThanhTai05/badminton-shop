import { Link } from "react-router-dom";
import { XCircle } from "lucide-react";
import PageTransition from "../components/PageTransition";

export default function PaymentCancelPage() {
  return (
    <PageTransition>
      <div className="mx-auto max-w-lg px-6 py-20 text-center">
        <div className="rounded-3xl border border-noir/10 bg-white p-10 shadow-luxury">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-50 text-amber-600">
            <XCircle className="h-9 w-9" />
          </div>
          <h1 className="mt-5 font-serif text-3xl font-bold text-noir">
            Giao dịch đã bị hủy
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-noir/65">
            Bạn đã hủy quá trình thanh toán trên Stripe. Đơn hàng ở trạng thái chờ vẫn được lưu
            trong tài khoản nếu bạn muốn thanh toán lại sau.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              to="/shop"
              className="rounded-full bg-noir px-7 py-3 text-xs font-semibold tracking-wider text-gold"
            >
              QUAY LẠI CỬA HÀNG
            </Link>
            <Link
              to="/profile"
              className="rounded-full border border-noir/20 px-7 py-3 text-xs font-semibold text-noir"
            >
              Xem đơn hàng của tôi
            </Link>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
