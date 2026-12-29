import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  Star,
  ShoppingBag,
  Zap,
  ShieldCheck,
  Truck,
  CheckCircle2,
  AlertTriangle,
  ChevronLeft,
  MessageCircle,
  Plus,
  Minus,
} from "lucide-react";
import PageTransition from "../components/PageTransition";
import { productAPI, reviewAPI } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { formatDateTime, formatVND, resolveImageUrl } from "../utils/format";

export default function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { addToCart, busy } = useCart();

  const [product, setProduct] = useState(null);
  const [selectedImage, setSelectedImage] = useState("");
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  // Review form state
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadProduct = async () => {
    setLoading(true);
    try {
      const { data } = await productAPI.getBySlug(slug);
      setProduct(data);
      setSelectedImage(data.images?.[0]?.image_url || data.thumbnail_url || "");
      const activeVariants = (data.variants || []).filter((v) => v.is_active);
      const defaultV = activeVariants.find((v) => v.stock > 0) || activeVariants[0] || null;
      setSelectedVariant(defaultV);
      setQuantity(1);

      const revRes = await reviewAPI.listByProduct(data.id);
      setReviews(revRes.data || []);
    } catch {
      toast.error("Không tìm thấy sản phẩm.");
      navigate("/shop");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProduct();
  }, [slug]);

  const handleAdd = async (buyNow = false) => {
    if (!selectedVariant) {
      toast.error("Vui lòng chọn phân loại sản phẩm.");
      return;
    }
    const ok = await addToCart(selectedVariant.id, quantity, !buyNow);
    if (ok && buyNow) {
      navigate("/checkout");
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast.error("Vui lòng đăng nhập để gửi đánh giá.");
      navigate("/auth");
      return;
    }
    setSubmittingReview(true);
    try {
      await reviewAPI.create(product.id, { rating, comment });
      toast.success("Cảm ơn bạn đã gửi đánh giá sản phẩm!");
      setComment("");
      setRating(5);
      await loadProduct();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Không thể gửi đánh giá.");
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading || !product) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-center text-slate-500">
        Đang tải chi tiết sản phẩm...
      </div>
    );
  }

  const activeVariants = (product.variants || []).filter((v) => v.is_active);
  const currentStock = selectedVariant?.stock ?? 0;

  return (
    <PageTransition>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <div className="mb-6 flex items-center gap-2 text-xs font-medium text-slate-500">
          <Link to="/shop" className="inline-flex items-center gap-1 font-bold text-navy hover:text-sport">
            <ChevronLeft className="h-4 w-4" /> Cửa hàng
          </Link>
          <span>/</span>
          {product.category && (
            <>
              <Link
                to={`/shop?category=${product.category.slug}`}
                className="hover:text-navy"
              >
                {product.category.name}
              </Link>
              <span>/</span>
            </>
          )}
          <span className="truncate text-slate-800">{product.name}</span>
        </div>

        <div className="grid gap-10 lg:grid-cols-12">
          {/* Left: Image Gallery */}
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
              <img
                src={resolveImageUrl(selectedImage)}
                alt={product.name}
                className="aspect-[4/3] w-full object-cover"
              />
            </div>

            {product.images?.length > 1 && (
              <div className="mt-3 grid grid-cols-5 gap-2.5">
                {product.images.map((img) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setSelectedImage(img.image_url)}
                    className={`overflow-hidden rounded-xl border-2 transition ${
                      selectedImage === img.image_url
                        ? "border-navy ring-2 ring-neon"
                        : "border-slate-200 opacity-75 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={resolveImageUrl(img.image_url)}
                      alt=""
                      className="aspect-square w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Info & Variant Selection */}
          <div className="lg:col-span-6">
            <div className="flex flex-wrap items-center gap-2">
              {product.brand?.name && (
                <span className="rounded-md bg-navy px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-neon">
                  {product.brand.name}
                </span>
              )}
              {product.category?.name && (
                <span className="rounded-md bg-slate-200 px-2.5 py-1 text-xs font-bold text-slate-700">
                  {product.category.name}
                </span>
              )}
            </div>

            <h1 className="mt-3 font-display text-3xl font-extrabold uppercase tracking-tight text-navy sm:text-4xl">
              {product.name}
            </h1>

            {/* Rating + SKU */}
            <div className="mt-3 flex flex-wrap items-center gap-4 text-sm">
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    className={`h-4 w-4 ${
                      s <= Math.round(product.avg_rating || 5)
                        ? "fill-amber-400 text-amber-400"
                        : "text-slate-300"
                    }`}
                  />
                ))}
                <span className="ml-1 font-bold text-navy">
                  {product.avg_rating > 0 ? product.avg_rating.toFixed(1) : "Chưa có"}
                </span>
                <span className="text-slate-400">({product.review_count} đánh giá)</span>
              </div>
              {selectedVariant && (
                <span className="font-mono text-xs text-slate-500">
                  SKU: <strong className="text-navy">{selectedVariant.sku}</strong>
                </span>
              )}
            </div>

            {/* Price */}
            <div className="mt-5 rounded-2xl bg-slate-100 p-4">
              <div className="text-3xl font-extrabold text-sport">
                {formatVND(selectedVariant ? selectedVariant.price : product.min_price)}
              </div>
              <div className="mt-1 flex items-center gap-2 text-xs">
                {currentStock > 5 ? (
                  <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" /> Còn hàng ({currentStock} sản phẩm)
                  </span>
                ) : currentStock > 0 ? (
                  <span className="inline-flex items-center gap-1 font-bold text-amber-700">
                    <AlertTriangle className="h-4 w-4" /> Sắp hết hàng — chỉ còn {currentStock} sản phẩm!
                  </span>
                ) : (
                  <span className="font-bold text-rose-600">Phân loại này tạm hết hàng</span>
                )}
              </div>
            </div>

            {/* Variant Selector */}
            <div className="mt-6">
              <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600">
                Chọn phân loại (Trọng lượng / Size / Màu sắc):
              </label>
              <div className="mt-2.5 flex flex-wrap gap-2.5">
                {activeVariants.map((v) => {
                  const isSelected = selectedVariant?.id === v.id;
                  const soldOut = v.stock <= 0;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => {
                        setSelectedVariant(v);
                        setQuantity(1);
                      }}
                      className={`rounded-xl border-2 px-4 py-2.5 text-left transition ${
                        isSelected
                          ? "border-navy bg-navy text-white shadow-sm"
                          : soldOut
                          ? "border-slate-200 bg-slate-100 text-slate-400"
                          : "border-slate-200 bg-white text-navy hover:border-navy"
                      }`}
                    >
                      <div className="text-xs font-bold">{v.name}</div>
                      <div
                        className={`mt-0.5 text-[11px] font-semibold ${
                          isSelected ? "text-neon" : "text-slate-500"
                        }`}
                      >
                        {formatVND(v.price)} {soldOut ? "• Hết" : `• Kho: ${v.stock}`}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity & CTA */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center rounded-xl border border-slate-300 bg-white">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="px-3.5 py-3 text-slate-600 hover:bg-slate-100"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="min-w-[40px] text-center text-sm font-extrabold">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(currentStock || 1, q + 1))}
                  className="px-3.5 py-3 text-slate-600 hover:bg-slate-100"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={busy || currentStock <= 0}
                onClick={() => handleAdd(false)}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-navy px-6 py-3.5 text-sm font-extrabold uppercase tracking-wider text-neon transition hover:bg-navy-soft disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>Thêm vào giỏ</span>
              </button>

              <button
                type="button"
                disabled={busy || currentStock <= 0}
                onClick={() => handleAdd(true)}
                className="flex items-center justify-center gap-2 rounded-xl bg-neon px-6 py-3.5 text-sm font-extrabold uppercase tracking-wider text-navy shadow-neon transition hover:bg-neon-dark disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
              >
                <Zap className="h-4 w-4 fill-navy" />
                <span>Mua ngay</span>
              </button>
            </div>

            {/* Description */}
            <div className="mt-7 border-t border-slate-200 pt-6">
              <h3 className="font-display text-xl font-extrabold uppercase text-navy">
                Mô tả &amp; Thông số kỹ thuật
              </h3>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                {product.description || "Sản phẩm dụng cụ cầu lông chính hãng phân phối tại SmashPro."}
              </p>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="flex items-center gap-2.5 rounded-xl bg-white p-3 text-xs font-medium text-slate-700 ring-1 ring-slate-200">
                  <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-600" />
                  <span>Cam kết 100% chính hãng, bảo hành 90 ngày</span>
                </div>
                <div className="flex items-center gap-2.5 rounded-xl bg-white p-3 text-xs font-medium text-slate-700 ring-1 ring-slate-200">
                  <Truck className="h-5 w-5 shrink-0 text-navy" />
                  <span>Freeship đơn từ 1.500.000₫ toàn quốc</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* REVIEWS SECTION */}
        <section className="mt-14 border-t border-slate-200 pt-10">
          <div className="flex items-center gap-2">
            <MessageCircle className="h-6 w-6 text-sport" />
            <h2 className="font-display text-3xl font-extrabold uppercase text-navy">
              Đánh giá từ người chơi ({reviews.length})
            </h2>
          </div>

          <div className="mt-6 grid gap-8 lg:grid-cols-12">
            {/* Write review form */}
            <div className="lg:col-span-5">
              <form
                onSubmit={handleSubmitReview}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <h3 className="text-base font-extrabold text-navy">Viết đánh giá của bạn</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Chia sẻ cảm nhận thực tế về độ đầm, cảm giác đánh hoặc form giày.
                </p>

                <div className="mt-4">
                  <label className="block text-xs font-bold uppercase text-slate-600">
                    Đánh giá sao
                  </label>
                  <div className="mt-2 flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className="p-1 transition hover:scale-110"
                      >
                        <Star
                          className={`h-7 w-7 ${
                            star <= rating
                              ? "fill-amber-400 text-amber-400"
                              : "text-slate-300"
                          }`}
                        />
                      </button>
                    ))}
                    <span className="ml-2 text-sm font-bold text-navy">{rating}/5 sao</span>
                  </div>
                </div>

                <div className="mt-4">
                  <label className="block text-xs font-bold uppercase text-slate-600">
                    Bình luận
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Ví dụ: Vợt 4U-G5 vung rất thoát tay, đập cầu cắm sân..."
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm focus:border-navy focus:bg-white focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingReview}
                  className="mt-4 w-full rounded-xl bg-navy py-3 text-xs font-extrabold uppercase tracking-wider text-neon transition hover:bg-navy-soft disabled:opacity-50"
                >
                  {submittingReview ? "Đang gửi..." : "Gửi đánh giá"}
                </button>
              </form>
            </div>

            {/* Review list */}
            <div className="space-y-4 lg:col-span-7">
              {reviews.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                  Chưa có đánh giá nào cho sản phẩm này. Hãy là người đầu tiên chia sẻ trải nghiệm!
                </div>
              ) : (
                reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-navy text-sm font-extrabold text-neon">
                          {(rev.user_name || "K").charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="text-sm font-bold text-navy">{rev.user_name}</div>
                          <div className="text-[11px] text-slate-400">
                            {formatDateTime(rev.created_at)}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`h-4 w-4 ${
                              s <= rev.rating
                                ? "fill-amber-400 text-amber-400"
                                : "text-slate-200"
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    {rev.comment && (
                      <p className="mt-3 text-sm leading-relaxed text-slate-700">{rev.comment}</p>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </section>
      </div>
    </PageTransition>
  );
}
