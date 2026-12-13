import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ShoppingBag,
  Plus,
  Minus,
  CheckCircle2,
  Shield,
  Package,
} from "lucide-react";
import PageTransition from "../components/PageTransition";
import ProductCard from "../components/ProductCard";
import { productAPI } from "../services/api";
import { formatVND, resolveImageUrl } from "../utils/format";
import { useCart } from "../context/CartContext";

export default function ProductDetailPage() {
  const { slug } = useParams();
  const { addToCart, busy } = useCart();
  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setQty(1);
    productAPI
      .getBySlug(slug)
      .then(async ({ data }) => {
        if (!active) return;
        setProduct(data);
        if (data.category?.slug) {
          const relRes = await productAPI.list({
            category_slug: data.category.slug,
            page_size: 4,
          });
          if (active) {
            setRelated((relRes.data?.items || []).filter((p) => p.id !== data.id).slice(0, 3));
          }
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-6 py-16">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-2">
          <div className="shimmer aspect-[4/5] rounded-3xl" />
          <div className="space-y-4">
            <div className="shimmer h-5 w-32 rounded" />
            <div className="shimmer h-10 w-3/4 rounded" />
            <div className="shimmer h-8 w-40 rounded" />
            <div className="shimmer h-28 w-full rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-24 text-center">
        <h1 className="font-serif text-3xl text-noir">Không tìm thấy sản phẩm</h1>
        <Link
          to="/shop"
          className="mt-6 inline-block rounded-full bg-noir px-6 py-3 text-xs font-semibold text-gold"
        >
          Quay lại cửa hàng
        </Link>
      </div>
    );
  }

  const outOfStock = product.stock <= 0;

  return (
    <PageTransition>
      <div className="mx-auto max-w-7xl px-6 py-10">
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-noir/65 uppercase hover:text-leather"
        >
          <ArrowLeft className="h-4 w-4" /> Quay lại bộ sưu tập
        </Link>

        <div className="mt-8 grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Product Visual */}
          <div className="lg:col-span-6">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="overflow-hidden rounded-3xl border border-noir/10 bg-cream-warm shadow-luxury"
            >
              <img
                src={resolveImageUrl(product.image_url)}
                alt={product.name}
                className="aspect-[4/5] w-full object-cover"
              />
            </motion.div>
          </div>

          {/* Product Details */}
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="text-xs font-semibold tracking-[0.25em] text-leather uppercase">
              {product.category?.name}
            </p>
            <h1 className="mt-2 font-serif text-3xl font-bold leading-tight text-noir sm:text-4xl">
              {product.name}
            </h1>

            <div className="mt-5 flex items-baseline gap-3">
              <span className="font-serif text-3xl font-bold text-noir">
                {formatVND(product.price)}
              </span>
              {product.original_price &&
                Number(product.original_price) > Number(product.price) && (
                  <span className="text-base text-noir/40 line-through">
                    {formatVND(product.original_price)}
                  </span>
                )}
            </div>

            <p className="mt-6 text-sm leading-relaxed text-noir/75">
              {product.description}
            </p>

            {/* Specs */}
            <div className="mt-7 grid grid-cols-2 gap-3 rounded-2xl border border-noir/10 bg-white p-4 text-xs">
              <div>
                <span className="text-noir/50">Chất liệu</span>
                <p className="mt-0.5 font-semibold text-noir">{product.material}</p>
              </div>
              <div>
                <span className="text-noir/50">Màu sắc</span>
                <p className="mt-0.5 font-semibold text-noir">{product.color}</p>
              </div>
              <div>
                <span className="text-noir/50">Tình trạng</span>
                <p className="mt-0.5 font-semibold text-emerald-700">
                  {outOfStock ? "Tạm hết hàng" : `Còn ${product.stock} sản phẩm`}
                </p>
              </div>
              <div>
                <span className="text-noir/50">Bảo hành</span>
                <p className="mt-0.5 font-semibold text-noir">24 tháng chính hãng</p>
              </div>
            </div>

            {/* Quantity & Add to Cart */}
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <div className="flex items-center rounded-xl border border-noir/20 bg-white">
                <button
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="px-4 py-3 text-noir hover:text-leather"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-10 text-center text-sm font-bold">{qty}</span>
                <button
                  onClick={() => setQty((q) => Math.min(product.stock || 1, q + 1))}
                  className="px-4 py-3 text-noir hover:text-leather"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <motion.button
                whileTap={{ scale: 0.96 }}
                disabled={busy || outOfStock}
                onClick={() => addToCart(product.id, qty, true)}
                className="flex flex-1 items-center justify-center gap-2.5 rounded-xl bg-noir px-8 py-3.5 text-xs font-bold tracking-[0.16em] text-gold shadow-gold transition hover:bg-noir-soft disabled:opacity-50"
              >
                <ShoppingBag className="h-4 w-4" />
                {outOfStock ? "TẠM HẾT HÀNG" : "THÊM VÀO GIỎ HÀNG"}
              </motion.button>
            </div>

            {/* Guarantees */}
            <div className="mt-8 flex flex-wrap gap-6 border-t border-noir/10 pt-6 text-xs text-noir/65">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-leather" /> Cam kết da thật 100%
              </span>
              <span className="flex items-center gap-1.5">
                <Package className="h-4 w-4 text-leather" /> Hộp quà tặng miễn phí
              </span>
              <span className="flex items-center gap-1.5">
                <Shield className="h-4 w-4 text-leather" /> Đổi trả trong 7 ngày
              </span>
            </div>
          </div>
        </div>

        {/* Related Products */}
        {related.length > 0 && (
          <section className="mt-20">
            <h2 className="font-serif text-2xl font-bold text-noir">
              Sản phẩm cùng danh mục
            </h2>
            <div className="mt-7 grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((p, idx) => (
                <ProductCard key={p.id} product={p} index={idx} />
              ))}
            </div>
          </section>
        )}
      </div>
    </PageTransition>
  );
}
