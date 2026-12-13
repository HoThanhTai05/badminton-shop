import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { Search, SlidersHorizontal, RotateCcw } from "lucide-react";
import PageTransition from "../components/PageTransition";
import ProductCard from "../components/ProductCard";
import ProductSkeleton from "../components/ProductSkeleton";
import { categoryAPI, productAPI } from "../services/api";

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [selectedCategory, setSelectedCategory] = useState(
    searchParams.get("category") || ""
  );
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sortBy, setSortBy] = useState("newest");

  useEffect(() => {
    setSelectedCategory(searchParams.get("category") || "");
  }, [searchParams]);

  useEffect(() => {
    categoryAPI.list().then(({ data }) => setCategories(data || []));
  }, []);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = {
          sort_by: sortBy,
          page_size: 24,
        };
        if (search.trim()) params.search = search.trim();
        if (selectedCategory) params.category_slug = selectedCategory;
        if (minPrice) params.min_price = minPrice;
        if (maxPrice) params.max_price = maxPrice;

        const { data } = await productAPI.list(params);
        if (!active) return;
        setProducts(data.items || []);
        setTotal(data.total || 0);
      } finally {
        if (active) setLoading(false);
      }
    }, 220);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search, selectedCategory, minPrice, maxPrice, sortBy]);

  const handleCategoryClick = (slug) => {
    setSelectedCategory(slug);
    if (slug) {
      setSearchParams({ category: slug });
    } else {
      setSearchParams({});
    }
  };

  const resetFilters = () => {
    setSearch("");
    setSelectedCategory("");
    setMinPrice("");
    setMaxPrice("");
    setSortBy("newest");
    setSearchParams({});
  };

  return (
    <PageTransition>
      <div className="mx-auto max-w-7xl px-6 py-12">
        <div className="border-b border-noir/10 pb-8">
          <p className="text-xs font-semibold tracking-[0.25em] text-leather uppercase">
            Atelier Noir Catalog
          </p>
          <h1 className="mt-2 font-serif text-4xl font-bold text-noir">
            Bộ Sưu Tập Phụ Kiện
          </h1>
          <p className="mt-2 text-sm text-noir/65">
            Tìm thấy <strong>{total}</strong> thiết kế thủ công sẵn sàng giao ngay.
          </p>
        </div>

        {/* Filters Bar */}
        <div className="mt-8 space-y-5 rounded-2xl border border-noir/10 bg-white p-5 shadow-sm">
          {/* Category Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => handleCategoryClick("")}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                !selectedCategory
                  ? "bg-noir text-gold"
                  : "bg-cream text-noir/75 hover:bg-cream-warm"
              }`}
            >
              Tất cả
            </motion.button>
            {categories.map((cat) => (
              <motion.button
                key={cat.id}
                whileTap={{ scale: 0.95 }}
                onClick={() => handleCategoryClick(cat.slug)}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                  selectedCategory === cat.slug
                    ? "bg-noir text-gold"
                    : "bg-cream text-noir/75 hover:bg-cream-warm"
                }`}
              >
                {cat.name}
              </motion.button>
            ))}
          </div>

          {/* Search + Price Range + Sort */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="relative md:col-span-4">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-noir/40" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm theo tên, chất liệu (da bò, len...)"
                className="w-full rounded-xl border border-noir/15 bg-cream py-2.5 pl-10 pr-4 text-xs text-noir outline-none focus:border-gold"
              />
            </div>

            <div className="flex items-center gap-2 md:col-span-4">
              <SlidersHorizontal className="h-4 w-4 shrink-0 text-leather" />
              <input
                type="number"
                min="0"
                step="100000"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                placeholder="Giá từ (VNĐ)"
                className="w-full rounded-xl border border-noir/15 bg-cream px-3 py-2.5 text-xs outline-none focus:border-gold"
              />
              <span className="text-noir/40">–</span>
              <input
                type="number"
                min="0"
                step="100000"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="Đến (VNĐ)"
                className="w-full rounded-xl border border-noir/15 bg-cream px-3 py-2.5 text-xs outline-none focus:border-gold"
              />
            </div>

            <div className="flex items-center gap-2 md:col-span-4">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="flex-1 rounded-xl border border-noir/15 bg-cream px-3 py-2.5 text-xs font-medium text-noir outline-none focus:border-gold"
              >
                <option value="newest">Mới nhất</option>
                <option value="price_asc">Giá: Thấp đến Cao</option>
                <option value="price_desc">Giá: Cao đến Thấp</option>
                <option value="name">Tên: A → Z</option>
              </select>
              <motion.button
                whileTap={{ scale: 0.94 }}
                onClick={resetFilters}
                title="Đặt lại bộ lọc"
                className="rounded-xl border border-noir/15 p-2.5 text-noir/70 transition hover:border-leather hover:text-leather"
              >
                <RotateCcw className="h-4 w-4" />
              </motion.button>
            </div>
          </div>
        </div>

        {/* Grid */}
        <div className="mt-10">
          {loading ? (
            <ProductSkeleton count={6} />
          ) : products.length === 0 ? (
            <div className="rounded-2xl border border-noir/10 bg-white py-20 text-center">
              <p className="font-serif text-xl text-noir">
                Không tìm thấy sản phẩm phù hợp
              </p>
              <p className="mt-1 text-sm text-noir/55">
                Hãy thử thay đổi từ khóa hoặc nới rộng khoảng giá.
              </p>
              <button
                onClick={resetFilters}
                className="mt-5 rounded-full bg-noir px-6 py-2.5 text-xs font-semibold text-gold"
              >
                Xóa bộ lọc
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((prod, idx) => (
                <ProductCard key={prod.id} product={prod} index={idx} />
              ))}
            </div>
          )}
        </div>
      </div>
    </PageTransition>
  );
}
