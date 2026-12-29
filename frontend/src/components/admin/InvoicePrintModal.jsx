import { Printer, X, Zap } from "lucide-react";
import { formatDateTime, formatVND, ORDER_STATUS_META } from "../../utils/format";

export default function InvoicePrintModal({ order, onClose }) {
  if (!order) return null;

  const subtotal = order.items.reduce(
    (sum, it) => sum + Number(it.price) * Number(it.quantity),
    0
  );
  const payment = order.payments?.[0];
  const stMeta = ORDER_STATUS_META[order.status] || { label: order.status };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-navy/70 p-4 backdrop-blur-sm">
      <div className="print-only-container my-8 w-full max-w-3xl rounded-2xl bg-white shadow-2xl">
        {/* Top Action Bar (hidden on print) */}
        <div className="no-print flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-3.5 rounded-t-2xl">
          <h3 className="text-sm font-extrabold uppercase text-navy">
            Xem trước &amp; In hóa đơn — {order.order_code}
          </h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-navy px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-neon hover:bg-navy-soft"
            >
              <Printer className="h-4 w-4" /> In / Xuất PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 hover:text-navy"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Printable Invoice Body */}
        <div className="p-8 text-slate-900">
          {/* Header */}
          <div className="flex items-start justify-between border-b-2 border-navy pb-6">
            <div>
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy text-neon">
                  <Zap className="h-5 w-5 fill-neon" />
                </div>
                <span className="font-display text-3xl font-extrabold tracking-wider text-navy">
                  SMASHPRO BADMINTON
                </span>
              </div>
              <p className="mt-2 text-xs text-slate-600">
                88 Nguyễn Thị Minh Khai, Quận 1, TP. Hồ Chí Minh
              </p>
              <p className="text-xs text-slate-600">
                Hotline: 1900 8866 • Website: smashpro.vn • Email: support@badminton.vn
              </p>
            </div>
            <div className="text-right">
              <h2 className="font-display text-2xl font-extrabold uppercase text-navy">
                HÓA ĐƠN BÁN HÀNG
              </h2>
              <p className="mt-1 font-mono text-sm font-bold text-sport">{order.order_code}</p>
              <p className="text-xs text-slate-500">Ngày lập: {formatDateTime(order.created_at)}</p>
              <p className="text-xs text-slate-600">Trạng thái: {stMeta.label}</p>
            </div>
          </div>

          {/* Customer Info */}
          <div className="mt-6 grid grid-cols-2 gap-6 rounded-xl bg-slate-50 p-4 text-xs">
            <div>
              <div className="font-extrabold uppercase tracking-wider text-slate-400">
                Thông tin khách hàng
              </div>
              <div className="mt-1.5 text-sm font-bold text-navy">{order.receiver_name}</div>
              <div className="mt-0.5 text-slate-700">SĐT: {order.receiver_phone}</div>
              {order.user_email && (
                <div className="mt-0.5 text-slate-700">Email: {order.user_email}</div>
              )}
              <div className="mt-0.5 text-slate-700">Địa chỉ: {order.shipping_address}</div>
            </div>
            <div>
              <div className="font-extrabold uppercase tracking-wider text-slate-400">
                Thông tin thanh toán
              </div>
              <div className="mt-1.5 text-slate-700">
                Phương thức:{" "}
                <strong className="uppercase text-navy">
                  {payment?.method === "stripe" ? "Stripe (Thẻ trực tuyến)" : "COD (Tiền mặt)"}
                </strong>
              </div>
              <div className="mt-0.5 text-slate-700">
                Trạng thái TT:{" "}
                <strong className="uppercase text-navy">{payment?.status || "pending"}</strong>
              </div>
              {payment?.paid_at && (
                <div className="mt-0.5 text-slate-700">
                  Thời gian TT: {formatDateTime(payment.paid_at)}
                </div>
              )}
              {order.note && (
                <div className="mt-1 text-slate-700">
                  Ghi chú: <em>{order.note}</em>
                </div>
              )}
            </div>
          </div>

          {/* Line Items Table */}
          <table className="mt-6 w-full border-collapse text-sm">
            <thead>
              <tr className="border-b-2 border-navy bg-slate-100 text-left text-xs uppercase text-navy">
                <th className="px-3 py-2.5">STT</th>
                <th className="px-3 py-2.5">Sản phẩm &amp; Phân loại</th>
                <th className="px-3 py-2.5 text-center">SL</th>
                <th className="px-3 py-2.5 text-right">Đơn giá</th>
                <th className="px-3 py-2.5 text-right">Thành tiền</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {order.items.map((it, idx) => (
                <tr key={it.id}>
                  <td className="px-3 py-3 text-slate-500">{idx + 1}</td>
                  <td className="px-3 py-3">
                    <div className="font-bold text-navy">{it.product_name}</div>
                    <div className="text-xs text-slate-500">{it.variant_name}</div>
                  </td>
                  <td className="px-3 py-3 text-center font-semibold">{it.quantity}</td>
                  <td className="px-3 py-3 text-right">{formatVND(it.price)}</td>
                  <td className="px-3 py-3 text-right font-bold text-navy">
                    {formatVND(it.subtotal)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totals */}
          <div className="mt-6 flex justify-end">
            <div className="w-72 space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Tạm tính:</span>
                <span>{formatVND(subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Phí vận chuyển:</span>
                <span>{formatVND(order.shipping_fee)}</span>
              </div>
              <div className="flex justify-between text-emerald-700">
                <span>Giảm giá:</span>
                <span>-{formatVND(order.discount_amount)}</span>
              </div>
              <div className="flex justify-between border-t-2 border-navy pt-2.5 text-lg font-extrabold text-navy">
                <span>TỔNG CỘNG:</span>
                <span className="text-sport">{formatVND(order.total_amount)}</span>
              </div>
            </div>
          </div>

          {/* Signatures */}
          <div className="mt-12 grid grid-cols-2 gap-8 border-t border-slate-200 pt-6 text-center text-xs text-slate-600">
            <div>
              <div className="font-bold uppercase text-navy">Người mua hàng</div>
              <div className="mt-1 text-[11px] italic">(Ký và ghi rõ họ tên)</div>
              <div className="mt-12 font-semibold">{order.receiver_name}</div>
            </div>
            <div>
              <div className="font-bold uppercase text-navy">Đại diện SmashPro Badminton</div>
              <div className="mt-1 text-[11px] italic">(Ký, đóng dấu xác nhận)</div>
              <div className="mt-12 font-semibold">Bộ phận Bán hàng &amp; Bảo hành</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
