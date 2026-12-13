import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, ShieldCheck, Award, Truck } from "lucide-react";
import PageTransition from "../components/PageTransition";
import ProductCard from "../components/ProductCard";
import ProductSkeleton from "../components/ProductSkeleton";
import { categoryAPI, productAPI } from "../services/api";
import { resolveImageUrl } from "../utils/format";

const heroContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.14, delayChildren: 0.1 },
  },
};

const heroLine = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] },
  },
};

export default function HomePage() {
  const [categories, setCategories] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);

  const heroRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const parallaxY = useTransform(scrollYProgress, [0, 1], [0, 75]);
  const parallaxScale = useTransform(scrollYProgress, [0, 1], [1, 1.07]);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const [catRes, prodRes] = await Promise.all([
          categoryAPI.list(),
          productAPI.list({ featured: true, page_size: 6 }),
        ]);
        if (!mounted) return;
        setCategories(catRes.data || []);
        setFeatured(prodRes.data?.items || []);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <PageTransition>
      {/* HERO SECTION: Staggered Text Reveal + Parallax Floating Visual */}
      <section
        ref={heroRef}
        className="relative overflow-hidden bg-noir text-cream"
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(212,175,55,0.16),transparent_48%),radial-gradient(circle_at_bottom_left,rgba(139,90,43,0.18),transparent_45%)]" />

        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-6 py-20 lg:grid-cols-12 lg:py-28">
          <motion.div
            variants={heroContainer}
            initial="hidden"
            animate="visible"
            className="relative z-10 lg:col-span-6"
          >
            <motion.p
              variants={heroLine}
              className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold/10 px-4 py-1.5 text-[11px] font-semibold tracking-[0.25em] text-gold uppercase"
            >
              Bộ sưu tập Thu — Đông 2026
            </motion.p>

            <motion.h1
              variants={heroLine}
              className="mt-6 font-serif text-4xl font-bold leading-[1.12] tracking-tight text-cream sm:text-5xl lg:text-6xl"
            >
              Nghệ Thuật Tối Giản
              <span className="block italic text-gold">Trên Từng Thớ Da</span>
            </motion.h1>

            <motion.p
              variants={heroLine}
              className="mt-6 max-w-lg text-sm leading-relaxed text-cream/75 sm:text-base"
            >
              Tuyển chọn ba dòng phụ kiện định hình khí chất: <strong>Mũ thủ công</strong>,{" "}
              <strong>Ví da bò Ý Full-grain</strong> và <strong>Thắt lưng da nguyên tấm</strong>{" "}
              với điểm nhấn khóa đồng nguyên khối.
            </motion.p>

            <motion.div variants={heroLine} className="mt-9 flex flex-wrap gap-4">
              <Link to="/shop">
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  className="inline-flex items-center gap-2.5 rounded-full bg-gold px-7 py-3.5 text-xs font-bold tracking-[0.18em] text-noir shadow-gold transition hover:bg-gold-light"
                >
                  KHÁM PHÁ BỘ SƯU TẬP
                  <ArrowRight className="h-4 w-4" />
                </motion.button>
              </Link>
              <Link to="/shop?category=vi-da">
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  className="rounded-full border border-cream/25 px-7 py-3.5 text-xs font-semibold tracking-[0.18em] text-cream transition hover:border-gold hover:text-gold"
                >
                  XEM VÍ DA THẬT
                </motion.button>
              </Link>
            </motion.div>
          </motion.div>

          {/* Parallax + Subtle Floating Hero Visual */}
          <div className="relative lg:col-span-6">
            <motion.div
              style={{ y: parallaxY, scale: parallaxScale }}
              className="relative mx-auto max-w-md lg:max-w-lg"
            >
              <motion.div
                animate={{ y: [0, -10, 0] }}
                transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }}
                className="relative overflow-hidden rounded-[2rem] border border-gold/25 bg-noir-soft shadow-2xl"
              >
                <img
                  src="https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=1000&q=85"
                  alt="Atelier Noir Signature Leather"
                  className="aspect-[4/5] w-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-noir via-noir/60 to-transparent p-6">
                  <p className="text-[11px] tracking-[0.22em] text-gold uppercase">
                    Signature Craft
                  </p>
                  <p className="mt-1 font-serif text-xl font-semibold text-cream">
                    Full-Grain Italian Veg-Tan
                  </p>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 3 SIGNATURE CATEGORIES */}
      <section className="mx-auto max-w-7xl px-6 py-20">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold tracking-[0.25em] text-leather uppercase">
              Ba Dòng Tuyệt Tác
            </p>
            <h2 className="mt-2 font-serif text-3xl font-bold text-noir sm:text-4xl">
              Danh Mục Chủ Đạo
            </h2>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-leather uppercase hover:text-noir"
          >
            Xem tất cả <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-7 md:grid-cols-3">
          {categories.map((cat, i) => (
            <motion.div
              key={cat.id}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55, delay: i * 0.1 }}
            >
              <Link
                to={`/shop?category=${cat.slug}`}
                className="group relative block aspect-[4/3] overflow-hidden rounded-2xl bg-noir"
              >
                <img
                  src={resolveImageUrl(cat.image_url)}
                  alt={cat.name}
                  className="h-full w-full object-cover opacity-85 transition-transform duration-700 group-hover:scale-110 group-hover:opacity-70"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-noir/90 via-noir/30 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6">
                  <h3 className="font-serif text-2xl font-bold text-cream group-hover:text-gold transition-colors">
                    {cat.name}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs text-cream/75">
                    {cat.description}
                  </p>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* FEATURED PRODUCTS */}
      <section className="mx-auto max-w-7xl px-6 py-8">
        <div className="mb-10 text-center">
          <p className="text-xs font-semibold tracking-[0.25em] text-leather uppercase">
            Tuyển Chọn Nổi Bật
          </p>
          <h2 className="mt-2 font-serif text-3xl font-bold text-noir sm:text-4xl">
            Thiết Kế Được Yêu Thích Nhất
          </h2>
        </div>

        {loading ? (
          <ProductSkeleton count={6} />
        ) : (
          <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((p, idx) => (
              <ProductCard key={p.id} product={p} index={idx} />
            ))}
          </div>
        )}
      </section>

      {/* BRAND PROMISES */}
      <section className="mx-auto mt-16 max-w-7xl px-6">
        <div className="grid grid-cols-1 gap-6 rounded-3xl border border-noir/10 bg-cream-warm p-8 md:grid-cols-3 md:p-12">
          {[
            {
              icon: Award,
              title: "Chất Liệu Nguyên Bản",
              desc: "100% da bò Ý Full-grain, da bê Pháp và len lông cừu Úc có chứng nhận nguồn gốc.",
            },
            {
              icon: ShieldCheck,
              title: "Thanh Toán Bảo Mật Stripe",
              desc: "Xác nhận thanh toán tức thì, tự động gửi hóa đơn điện tử chi tiết qua email.",
            },
            {
              icon: Truck,
              title: "Hộp Quà Cao Cấp",
              desc: "Mỗi đơn hàng được đóng gói hộp đen ép kim vàng đồng kèm túi dustbag bảo vệ.",
            },
          ].map((item) => (
            <div key={item.title} className="flex gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-noir text-gold">
                <item.icon className="h-5 w-5" />
              </div>
              <div>
                <h4 className="font-serif text-lg font-semibold text-noir">
                  {item.title}
                </h4>
                <p className="mt-1 text-xs leading-relaxed text-noir/65">
                  {item.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </PageTransition>
  );
}
