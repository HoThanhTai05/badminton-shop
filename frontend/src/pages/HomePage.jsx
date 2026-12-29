import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ArrowRight,
  Zap,
  ShieldCheck,
  Truck,
  Sparkles,
  Tag,
  Copy,
  Award,
  Flame,
} from "lucide-react";
import PageTransition from "../components/PageTransition";
import ProductCard from "../components/ProductCard";
import ProductSkeleton from "../components/ProductSkeleton";
import { brandAPI, categoryAPI, couponAPI, productAPI } from "../services/api";
import { formatVND } from "../utils/format";

const CATEGORY_VISUALS = {
  "vot-cau-long":
    "https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=700&q=80",
  "giay-cau-long":
    "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=700&q=80",
  "qua-cau-long":
    "https://images.unsplash.com/photo-1599474924187-334a4ae5bd3c?auto=format&fit=crop&w=700&q=80",
  "balo-tui-vot":
    "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=700&q=80",
  "phu-kien":
    "https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&w=700&q=80",
};

export default function HomePage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      productAPI.list({ page_size: 8, sort: "newest" }),
      categoryAPI.list(),
      brandAPI.list(),
      couponAPI.listPublic(),
    ])
      .then(([pRes, cRes, bRes, cpRes]) => {
        setProducts(pRes.data.items || []);
        setCategories(cRes.data || []);
        setBrands(bRes.data || []);
        setCoupons(cpRes.data || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const copyCode = (code) => {
    navigator.clipboard?.writeText(code);
    toast.success(`Đã sao chép mã ${code}!`);
  };

  return (
    <PageTransition>
      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-navy text-white">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-25"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=1600&q=80')",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-navy via-navy/90 to-navy/60" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-20 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-28">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-neon/40 bg-neon/10 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-neon">
              <Zap className="h-3.5 w-3.5 fill-neon" />
              <span>Bộ Sưu Tập Cầu Lông Pro 2026</span>
            </div>
            <h1 className="mt-5 font-display text-5xl font-extrabold uppercase leading-[0.95] tracking-tight sm:text-6xl lg:text-7xl">
              BỨT PHÁ TỐC ĐỘ <br />
              <span className="text-neon">LÀM CHỦ MỌI CÚ SMASH</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300">
              Hệ thống dụng cụ cầu lông chính hãng hàng đầu — Vợt Yonex Astrox, Li-Ning Axforce,
              Victor Ryuga, Giày thi đấu Power Cushion cùng trợ lý AI tư vấn thông số chuẩn lực tay.
            </p>
            <div className="mt-8 flex flex-wrap gap-3.5">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 rounded-xl bg-neon px-7 py-3.5 text-sm font-extrabold uppercase tracking-wider text-navy shadow-neon transition hover:bg-neon-dark"
              >
                <span>Mua sắm ngay</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/shop?category=vot-cau-long"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-7 py-3.5 text-sm font-bold uppercase tracking-wider text-white backdrop-blur-sm transition hover:border-neon hover:text-neon"
              >
                <span>Khám phá Vợt Pro</span>
              </Link>
            </div>

            {/* Stats */}
            <div className="mt-10 grid max-w-md grid-cols-3 gap-4 border-t border-white/10 pt-6">
              <div>
                <div className="font-display text-3xl font-extrabold text-neon">100%</div>
                <div className="text-xs text-slate-400">Chính hãng tem BWF</div>
              </div>
              <div>
                <div className="font-display text-3xl font-extrabold text-white">4+</div>
                <div className="text-xs text-slate-400">Hãng hàng đầu</div>
              </div>
              <div>
                <div className="font-display text-3xl font-extrabold text-white">24/7</div>
                <div className="text-xs text-slate-400">AI Tư vấn chọn vợt</div>
              </div>
            </div>
          </div>

          <div className="hidden lg:col-span-5 lg:block">
            <div className="relative rounded-3xl border border-white/10 bg-navy-card/80 p-5 shadow-2xl backdrop-blur-md">
              <img
                src="https://images.unsplash.com/photo-1613918431703-aa50889e3be8?auto=format&fit=crop&w=900&q=80"
                alt="Badminton Pro Gear"
                className="aspect-[4/3] w-full rounded-2xl object-cover"
              />
              <div className="mt-4 flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-neon">
                    Best Seller
                  </span>
                  <h3 className="text-lg font-extrabold text-white">Yonex Astrox 100ZZ Kurenai</h3>
                </div>
                <Link
                  to="/product/yonex-astrox-100zz-kurenai"
                  className="rounded-xl bg-neon px-4 py-2 text-xs font-extrabold text-navy hover:bg-neon-dark"
                >
                  Xem ngay
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BRANDS BAR */}
      {brands.length > 0 && (
        <section className="border-b border-slate-200 bg-white py-6">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <span className="text-xs font-extrabold uppercase tracking-widest text-slate-400">
              Thương hiệu phân phối:
            </span>
            <div className="flex flex-wrap items-center gap-3">
              {brands.map((b) => (
                <Link
                  key={b.id}
                  to={`/shop?brand=${encodeURIComponent(b.name)}`}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-5 py-2 font-display text-lg font-extrabold uppercase tracking-wider text-navy transition hover:border-navy hover:bg-navy hover:text-neon"
                >
                  {b.name}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* PROMO COUPONS STRIP */}
      {coupons.length > 0 && (
        <section className="bg-slate-100 py-8">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-4 flex items-center gap-2">
              <Tag className="h-5 w-5 text-sport" />
              <h2 className="font-display text-2xl font-extrabold uppercase tracking-wide text-navy">
                Mã giảm giá đang áp dụng
              </h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {coupons.slice(0, 3).map((cp) => (
                <div
                  key={cp.id}
                  className="flex items-center justify-between rounded-2xl border border-dashed border-navy/30 bg-white p-4 shadow-sm"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-navy px-2.5 py-0.5 font-mono text-xs font-extrabold text-neon">
                        {cp.code}
                      </span>
                      <span className="text-xs font-bold text-sport">
                        {cp.discount_type === "percent"
                          ? `Giảm ${Number(cp.discount_value)}%`
                          : `Giảm ${formatVND(cp.discount_value)}`}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-500">
                      Đơn tối thiểu {formatVND(cp.min_order_amount)} • Còn{" "}
                      {Math.max(0, cp.max_uses - cp.used_count)} lượt
                    </p>
                  </div>
                  <button
                    onClick={() => copyCode(cp.code)}
                    className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-navy transition hover:bg-navy hover:text-neon"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Sao chép
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CATEGORIES GRID */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-widest text-sport">
              Trang bị toàn diện
            </span>
            <h2 className="mt-1 font-display text-3xl font-extrabold uppercase tracking-tight text-navy sm:text-4xl">
              Danh mục dụng cụ cầu lông
            </h2>
          </div>
          <Link
            to="/shop"
            className="hidden items-center gap-1 text-sm font-bold text-navy hover:text-sport sm:inline-flex"
          >
            Xem tất cả <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/shop?category=${cat.slug}`}
              className="group relative flex h-48 items-end overflow-hidden rounded-2xl bg-navy p-4 text-white shadow-sm"
            >
              <img
                src={CATEGORY_VISUALS[cat.slug] || CATEGORY_VISUALS["vot-cau-long"]}
                alt={cat.name}
                className="absolute inset-0 h-full w-full object-cover opacity-55 transition duration-500 group-hover:scale-110 group-hover:opacity-70"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/40 to-transparent" />
              <div className="relative z-10">
                <div className="font-display text-xl font-extrabold uppercase tracking-wide group-hover:text-neon">
                  {cat.name}
                </div>
                <div className="text-xs text-slate-300">{cat.product_count} sản phẩm</div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* FEATURED PRODUCTS */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-sport">
              <Flame className="h-4 w-4" />
              <span>Nổi bật tại SmashPro</span>
            </div>
            <h2 className="mt-1 font-display text-3xl font-extrabold uppercase tracking-tight text-navy sm:text-4xl">
              Sản phẩm mới &amp; bán chạy
            </h2>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 rounded-xl bg-navy px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-neon hover:bg-navy-soft"
          >
            Xem kho hàng <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {loading
            ? Array.from({ length: 8 }).map((_, i) => <ProductSkeleton key={i} />)
            : products.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>

      {/* VALUE PROPS */}
      <section className="border-t border-slate-200 bg-white py-14">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
          {[
            {
              icon: ShieldCheck,
              title: "Chính hãng 100%",
              desc: "Tem chống giả & bảo hành điện tử từ Yonex, Li-Ning, Victor, Mizuno.",
            },
            {
              icon: Truck,
              title: "Freeship từ 1.5 triệu",
              desc: "Giao nhanh toàn quốc, đóng gói ống cứng bảo vệ khung vợt tuyệt đối.",
            },
            {
              icon: Award,
              title: "Đan vợt chuẩn kỹ thuật",
              desc: "Máy đan điện tử căng chuẩn từng 0.5kg theo yêu cầu trong ghi chú đơn.",
            },
            {
              icon: Sparkles,
              title: "AI Tư vấn thông số",
              desc: "Chọn vợt 3U/4U/5U, điểm cân bằng và size giày ngay với SmashPro AI.",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-slate-200 bg-slate-50 p-5"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy text-neon">
                <item.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-extrabold text-navy">{item.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </PageTransition>
  );
}
