import { AnimatePresence, motion } from "framer-motion";
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight, Truck } from "lucide-react";
import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { formatVND, resolveImageUrl } from "../utils/format";

const FREE_SHIP_THRESHOLD = 1500000;

export default function CartDrawer() {
  const { cart, drawerOpen, setDrawerOpen, updateQuantity, removeItem, busy } = useCart();
  const totalAmount = Number(cart.total_amount || 0);
  const remainingForFreeShip = Math.max(0, FREE_SHIP_THRESHOLD - totalAmount);
  const progress = Math.min(100, (totalAmount / FREE_SHIP_THRESHOLD) * 100);

  return (
    <AnimatePresence>
      {drawerOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setDrawerOpen(false)}
            className="no-print fixed inset-0 z-50 bg-navy/60 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 280 }}
            className="no-print fixed bottom-0 right-0 top-0 z-50 flex w-full max-w-md flex-col bg-white shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-200 bg-navy px-5 py-4 text-white">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-5 w-5 text-neon" />
                <h3 className="font-display text-xl font-bold uppercase tracking-wider">
                  Giỏ hàng ({cart.total_items})
                </h3>
              </div>
              <button
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Free shipping bar */}
            {cart.items.length > 0 && (
              <div className="border-b border-slate-100 bg-slate-50 px-5 py-3">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
                  <Truck className="h-4 w-4 text-emerald-600" />
                  {remainingForFreeShip === 0 ? (
                    <span className="font-bold text-emerald-700">
                      Đơn hàng của bạn được MIỄN PHÍ VẬN CHUYỂN!
                    </span>
                  ) : (
                    <span>
                      Mua thêm{" "}
                      <strong className="text-sport">{formatVND(remainingForFreeShip)}</strong> để
                      được Freeship!
                    </span>
                  )}
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-neon-dark transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Items */}
            <div className="flex-1 overflow-y-auto p-5">
              {cart.items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                    <ShoppingBag className="h-8 w-8" />
                  </div>
                  <p className="mt-4 text-base font-bold text-navy">Giỏ hàng đang trống</p>
                  <p className="mt-1 text-sm text-slate-500">
                    Hãy chọn vợt, giày hoặc phụ kiện cầu lông yêu thích nhé!
                  </p>
                  <Link
                    to="/shop"
                    onClick={() => setDrawerOpen(false)}
                    className="mt-5 rounded-xl bg-navy px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-neon hover:bg-navy-soft"
                  >
                    Khám phá cửa hàng
                  </Link>
                </div>
              ) : (
                <ul className="space-y-4">
                  {cart.items.map((item) => (
                    <li
                      key={item.id}
                      className="flex gap-3.5 rounded-xl border border-slate-200 p-3"
                    >
                      <Link
                        to={`/product/${item.product_slug}`}
                        onClick={() => setDrawerOpen(false)}
                        className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-slate-100"
                      >
                        <img
                          src={resolveImageUrl(item.image_url)}
                          alt={item.product_name}
                          className="h-full w-full object-cover"
                        />
                      </Link>
                      <div className="flex flex-1 flex-col">
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            to={`/product/${item.product_slug}`}
                            onClick={() => setDrawerOpen(false)}
                            className="line-clamp-2 text-sm font-bold text-navy hover:text-sport"
                          >
                            {item.product_name}
                          </Link>
                          <button
                            disabled={busy}
                            onClick={() => removeItem(item.id)}
                            className="text-slate-400 hover:text-sport"
                            title="Xóa"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        <p className="mt-0.5 text-xs font-medium text-slate-500">
                          {item.variant_name} • <span className="font-mono">{item.sku}</span>
                        </p>

                        <div className="mt-auto flex items-center justify-between pt-2">
                          <div className="inline-flex items-center rounded-lg border border-slate-200">
                            <button
                              disabled={busy}
                              onClick={() => updateQuantity(item.id, item.quantity - 1)}
                              className="px-2 py-1 text-slate-600 hover:bg-slate-100"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="min-w-[28px] text-center text-xs font-bold">
                              {item.quantity}
                            </span>
                            <button
                              disabled={busy || item.quantity >= item.stock}
                              onClick={() => updateQuantity(item.id, item.quantity + 1)}
                              className="px-2 py-1 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <span className="text-sm font-extrabold text-sport">
                            {formatVND(item.subtotal)}
                          </span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Footer */}
            {cart.items.length > 0 && (
              <div className="border-t border-slate-200 bg-slate-50 p-5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-600">Tạm tính</span>
                  <span className="text-xl font-extrabold text-navy">
                    {formatVND(cart.total_amount)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Mã giảm giá (CAULONG10, FREESHIP) áp dụng ở bước thanh toán.
                </p>
                <Link
                  to="/checkout"
                  onClick={() => setDrawerOpen(false)}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-neon py-3.5 text-sm font-extrabold uppercase tracking-wider text-navy shadow-neon transition hover:bg-neon-dark"
                >
                  <span>Tiến hành đặt hàng</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
