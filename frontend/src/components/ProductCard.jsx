import { Link } from "react-router-dom";
import { Star, ShoppingBag, Flame, AlertTriangle } from "lucide-react";
import { formatVND, resolveImageUrl } from "../utils/format";
import { useCart } from "../context/CartContext";

export default function ProductCard({ product }) {
  const { addToCart, busy } = useCart();

  const activeVariants = (product.variants || []).filter((v) => v.is_active);
  const firstInStock = activeVariants.find((v) => v.stock > 0);
  const isOutOfStock = product.total_stock <= 0;
  const isLowStock = product.total_stock > 0 && product.total_stock <= 5;
  const hasRange = Number(product.max_price) > Number(product.min_price);

  const handleQuickAdd = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!firstInStock) return;
    await addToCart(firstInStock.id, 1, true);
  };

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all duration-300 hover:-translate-y-1 hover:border-navy/30 hover:shadow-sport">
      <Link to={`/product/${product.slug}`} className="relative block aspect-[4/3] overflow-hidden bg-slate-100">
        <img
          src={resolveImageUrl(product.thumbnail_url)}
          alt={product.name}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
        />

        {/* Top badges */}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {product.brand?.name && (
            <span className="rounded-md bg-navy/90 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-neon backdrop-blur-sm">
              {product.brand.name}
            </span>
          )}
          {isOutOfStock ? (
            <span className="rounded-md bg-rose-600 px-2 py-1 text-[10px] font-bold uppercase text-white">
              Hết hàng
            </span>
          ) : isLowStock ? (
            <span className="inline-flex items-center gap-1 rounded-md bg-amber-500 px-2 py-1 text-[10px] font-bold uppercase text-navy">
              <AlertTriangle className="h-3 w-3" /> Sắp hết
            </span>
          ) : null}
        </div>

        {/* Variants count badge */}
        {activeVariants.length > 1 && (
          <span className="absolute bottom-3 left-3 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-semibold text-navy shadow-sm backdrop-blur-sm">
            {activeVariants.length} tùy chọn
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          <span>{product.category?.name || "Dụng cụ cầu lông"}</span>
          <span className="inline-flex items-center gap-1 text-amber-500">
            <Star className="h-3.5 w-3.5 fill-amber-400" />
            <span className="text-slate-700">
              {product.avg_rating > 0 ? product.avg_rating.toFixed(1) : "Mới"}
            </span>
            {product.review_count > 0 && (
              <span className="text-slate-400">({product.review_count})</span>
            )}
          </span>
        </div>

        <Link
          to={`/product/${product.slug}`}
          className="mt-1.5 line-clamp-2 text-sm font-bold leading-snug text-navy transition group-hover:text-sport"
        >
          {product.name}
        </Link>

        {/* Variant chips preview */}
        {activeVariants.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1">
            {activeVariants.slice(0, 2).map((v) => (
              <span
                key={v.id}
                className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600"
              >
                {v.name}
              </span>
            ))}
            {activeVariants.length > 2 && (
              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                +{activeVariants.length - 2}
              </span>
            )}
          </div>
        )}

        <div className="mt-auto flex items-end justify-between gap-2 pt-4">
          <div>
            <div className="text-base font-extrabold text-sport">
              {formatVND(product.min_price)}
            </div>
            {hasRange && (
              <div className="text-[11px] text-slate-400">
                đến {formatVND(product.max_price)}
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={isOutOfStock || busy || !firstInStock}
            onClick={handleQuickAdd}
            className="inline-flex items-center gap-1.5 rounded-xl bg-navy px-3 py-2 text-xs font-bold text-neon transition hover:bg-neon hover:text-navy disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            title={firstInStock ? `Thêm nhanh: ${firstInStock.name}` : "Hết hàng"}
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>Thêm</span>
          </button>
        </div>
      </div>
    </div>
  );
}
