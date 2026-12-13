import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight } from "lucide-react";
import { useCart } from "../context/CartContext";
import { formatVND, resolveImageUrl } from "../utils/format";

export default function CartDrawer() {
  const { cart, drawerOpen, setDrawerOpen, updateQuantity, removeItem, busy } = useCart();
  const navigate = useNavigate();

  const handleCheckout = () => {
    setDrawerOpen(false);
    navigate("/checkout");
  };

  return (
    <AnimatePresence>
      {drawerOpen && (
        <>
          {/* Backdrop Blur Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 z-50 bg-noir/55 backdrop-blur-sm"
          />

          {/* Slide-over Panel */}
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col bg-cream shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-noir/10 px-6 py-5">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-5 w-5 text-leather" />
                <h2 className="font-serif text-xl font-semibold text-noir">
                  Giỏ hàng ({cart.total_items || 0})
                </h2>
              </div>
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={() => setDrawerOpen(false)}
                className="rounded-full p-2 text-noir/70 transition hover:bg-noir/5 hover:text-noir"
              >
                <X className="h-5 w-5" />
              </motion.button>
            </div>

            {/* Cart Items */}
            <div className="flex-1 overflow-y-auto px-6 py-4">
              {!cart.items?.length ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-cream-warm text-leather">
                    <ShoppingBag className="h-7 w-7" />
                  </div>
                  <p className="mt-4 font-serif text-lg font-medium text-noir">
                    Giỏ hàng đang trống
                  </p>
                  <p className="mt-1 text-sm text-noir/55">
                    Khám phá bộ sưu tập Mũ, Ví da và Nịt thủ công của Atelier Noir.
                  </p>
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={() => {
                      setDrawerOpen(false);
                      navigate("/shop");
                    }}
                    className="mt-6 rounded-full bg-noir px-6 py-2.5 text-xs font-semibold tracking-wider text-gold"
                  >
                    KHÁM PHÁ NGAY
                  </motion.button>
                </div>
              ) : (
                <ul className="space-y-4">
                  <AnimatePresence initial={false}>
                    {cart.items.map((item) => (
                      <motion.li
                        key={item.id}
                        layout
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: 40 }}
                        className="flex gap-4 rounded-xl border border-noir/8 bg-white p-3"
                      >
                        <img
                          src={resolveImageUrl(item.product.image_url)}
                          alt={item.product.name}
                          className="h-24 w-20 rounded-lg object-cover"
                        />
                        <div className="flex flex-1 flex-col justify-between">
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <h4 className="line-clamp-2 font-serif text-sm font-semibold text-noir">
                                {item.product.name}
                              </h4>
                              <button
                                disabled={busy}
                                onClick={() => removeItem(item.id)}
                                className="text-noir/40 transition hover:text-rose-600"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                            <p className="mt-0.5 text-xs text-leather">
                              {formatVND(item.product.price)}
                            </p>
                          </div>

                          <div className="mt-2 flex items-center justify-between">
                            <div className="flex items-center rounded-lg border border-noir/15 bg-cream">
                              <button
                                disabled={busy}
                                onClick={() => updateQuantity(item.id, item.quantity - 1)}
                                className="px-2.5 py-1 text-noir hover:text-leather"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="w-7 text-center text-xs font-semibold">
                                {item.quantity}
                              </span>
                              <button
                                disabled={busy}
                                onClick={() => updateQuantity(item.id, item.quantity + 1)}
                                className="px-2.5 py-1 text-noir hover:text-leather"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <span className="text-sm font-bold text-noir">
                              {formatVND(item.subtotal)}
                            </span>
                          </div>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              )}
            </div>

            {/* Footer Checkout */}
            {cart.items?.length > 0 && (
              <div className="border-t border-noir/10 bg-white px-6 py-5">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-noir/65">Tạm tính</span>
                  <span className="font-serif text-xl font-bold text-noir">
                    {formatVND(cart.total_amount)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-noir/50">
                  Miễn phí giao hàng toàn quốc &amp; hộp quà Atelier Noir.
                </p>
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  onClick={handleCheckout}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-noir py-3.5 text-xs font-semibold tracking-[0.15em] text-gold shadow-gold transition hover:bg-noir-soft"
                >
                  THANH TOÁN QUA STRIPE
                  <ArrowRight className="h-4 w-4" />
                </motion.button>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
