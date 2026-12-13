import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ShoppingBag, Sparkles } from "lucide-react";
import { formatVND, resolveImageUrl } from "../utils/format";
import { useCart } from "../context/CartContext";

export default function ProductCard({ product, index = 0 }) {
  const { addToCart, busy } = useCart();

  const hasDiscount =
    product.original_price && Number(product.original_price) > Number(product.price);
  const outOfStock = product.stock <= 0;

  return (
    <motion.article
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.5, delay: (index % 3) * 0.08, ease: [0.22, 1, 0.36, 1] }}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-noir/8 bg-white shadow-sm transition-shadow duration-500 hover:shadow-luxury"
    >
      {/* Image Container with Smooth Scale & Slide-up Quick Add */}
      <div className="relative aspect-[4/5] overflow-hidden bg-cream-warm">
        <Link to={`/product/${product.slug}`} className="block h-full w-full">
          <img
            src={resolveImageUrl(product.image_url)}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
          />
        </Link>

        {/* Badges */}
        <div className="pointer-events-none absolute left-3 top-3 flex flex-col gap-1.5">
          {product.is_featured && (
            <span className="inline-flex items-center gap-1 rounded-full bg-noir/85 px-2.5 py-1 text-[10px] font-semibold tracking-wider text-gold backdrop-blur-sm uppercase">
              <Sparkles className="h-3 w-3" /> Signature
            </span>
          )}
          {hasDiscount && (
            <span className="inline-flex w-fit rounded-full bg-leather px-2.5 py-1 text-[10px] font-semibold tracking-wider text-cream uppercase">
              Ưu đãi
            </span>
          )}
          {outOfStock && (
            <span className="inline-flex w-fit rounded-full bg-rose-600 px-2.5 py-1 text-[10px] font-semibold text-white uppercase">
              Hết hàng
            </span>
          )}
        </div>

        {/* Slide-up Quick Add Button */}
        <div className="absolute inset-x-3 bottom-3 translate-y-4 opacity-0 transition-all duration-300 ease-out group-hover:translate-y-0 group-hover:opacity-100">
          <motion.button
            whileTap={{ scale: 0.95 }}
            disabled={busy || outOfStock}
            onClick={() => addToCart(product.id, 1, true)}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-noir/92 py-3 text-xs font-semibold tracking-wider text-gold shadow-lg backdrop-blur-md transition hover:bg-noir disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ShoppingBag className="h-4 w-4" />
            {outOfStock ? "TẠM HẾT HÀNG" : "THÊM NHANH VÀO GIỎ"}
          </motion.button>
        </div>
      </div>

      {/* Info */}
      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.18em] text-leather uppercase">
            {product.category?.name || "Phụ kiện"}
          </p>
          <Link to={`/product/${product.slug}`}>
            <h3 className="mt-1.5 line-clamp-2 font-serif text-lg font-semibold leading-snug text-noir transition-colors group-hover:text-leather">
              {product.name}
            </h3>
          </Link>
          <p className="mt-1 line-clamp-1 text-xs text-noir/55">
            {product.material} • {product.color}
          </p>
        </div>

        <div className="mt-4 flex items-baseline gap-2.5 border-t border-noir/5 pt-3">
          <span className="text-base font-bold text-noir">
            {formatVND(product.price)}
          </span>
          {hasDiscount && (
            <span className="text-xs text-noir/40 line-through">
              {formatVND(product.original_price)}
            </span>
          )}
        </div>
      </div>
    </motion.article>
  );
}
