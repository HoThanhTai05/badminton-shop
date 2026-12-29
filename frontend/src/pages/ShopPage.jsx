import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal, X } from "lucide-react";
import PageTransition from "../components/PageTransition";
import ProductCard from "../components/ProductCard";
import ProductSkeleton from "../components/ProductSkeleton";
import { brandAPI, categoryAPI, productAPI } from "../services/api";

const PRICE_RANGES = [
  { label: "Tất cả mức giá", min: "", max: "" },
  { label: "Dưới 500.000₫", min: "", max: "500000" },
  { label: "500.000₫ – 1.500.000₫", min: "500000", max: "1500000" },
  { label: "1.500.000₫ – 3.000.000₫", min: "1500000", max: "3000000" },
  { label: "Trên 3.000.000₫", min: "3000000", max: "" },
];

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState(searchParams.get("q") || "");
  const [categorySlug, setCategorySlug] = useState(searchParams.get("category") || "");
  const [brandName, setBrandName] = useState(searchParams.get("brand") || "");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sort, setSort] = useState("newest");

  useEffect(() => {
    setCategorySlug(searchParams.get("category") || "");
    setBrandName(searchParams.get("brand") || "");
    setQ(searchParams.get("q") || "");
  }, [searchParams]);

  useEffect(() => {
    Promise.all([categoryAPI.list(), brandAPI.list()])
      .then(([cRes, bRes]) => {
        setCategories(cRes.data || []);
        setBrands(bRes.data || []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = { sort, page_size: 48 };
    if (q.trim()) params.q = q.trim();
    if (categorySlug) params.category_slug = categorySlug;
    if (brandName) params.brand_name = brandName;
    if (minPrice) params.min_price = minPrice;
    if (maxPrice) params.max_price = maxPrice;

    productAPI
      .list(params)
      .then(({ data }) => {
        setProducts(data.items || []);
        setTotal(data.total || 0);
      })
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, [q, categorySlug, brandName, minPrice, maxPrice, sort]);

  const resetFilters = () => {
    setQ("");
    setCategorySlug("");
    setBrandName("");
    setMinPrice("");
    setMaxPrice("");
    setSort("newest");
    setSearchParams({});
  };

  return (
    <PageTransition>
      {/* Banner */}
      <div className="bg-navy py-10 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-extrabold uppercase tracking-widest text-neon">
            Kho Dụng Cụ Cầu Lông Chính Hãng
          </p>
          <h1 className="mt-1 font-display text-4xl font-extrabold uppercase tracking-tight sm:text-5xl">
            {categorySlug
              ? categories.find((c) => c.slug === categorySlug)?.name || "Cửa hàng SmashPro"
              : "Tất cả sản phẩm cầu lông"}
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Hiển thị {total} sản phẩm chính hãng — chọn biến thể 3U/4U, size giày và màu sắc theo ý muốn.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Filter Toolbar */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="grid gap-3 md:grid-cols-12">
            {/* Search */}
            <div className="relative md:col-span-4">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Tìm vợt Astrox, giày 65Z3, cầu AS-50..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm focus:border-navy focus:bg-white focus:outline-none"
              />
            </div>

            {/* Category */}
            <div className="md:col-span-2">
              <select
                value={categorySlug}
                onChange={(e) => setCategorySlug(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium focus:border-navy focus:bg-white focus:outline-none"
              >
                <option value="">Tất cả danh mục</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Brand */}
            <div className="md:col-span-2">
              <select
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium focus:border-navy focus:bg-white focus:outline-none"
              >
                <option value="">Tất cả thương hiệu</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.name}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Price Range */}
            <div className="md:col-span-2">
              <select
                value={`${minPrice}-${maxPrice}`}
                onChange={(e) => {
                  const [mn, mx] = e.target.value.split("-");
                  setMinPrice(mn || "");
                  setMaxPrice(mx || "");
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium focus:border-navy focus:bg-white focus:outline-none"
              >
                {PRICE_RANGES.map((r) => (
                  <option key={r.label} value={`${r.min}-${r.max}`}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Sort */}
            <div className="md:col-span-2">
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium focus:border-navy focus:bg-white focus:outline-none"
              >
                <option value="newest">Mới nhất</option>
                <option value="price_asc">Giá tăng dần</option>
                <option value="price_desc">Giá giảm dần</option>
                <option value="rating">Đánh giá cao nhất</option>
                <option value="name_asc">Tên A → Z</option>
              </select>
            </div>
          </div>

          {/* Active filters chips */}
          {(q || categorySlug || brandName || minPrice || maxPrice) && (
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-xs">
              <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" />
              <span className="font-semibold text-slate-500">Đang lọc:</span>
              {categorySlug && (
                <span className="rounded-full bg-navy px-2.5 py-1 font-bold text-neon">
                  {categories.find((c) => c.slug === categorySlug)?.name || categorySlug}
                </span>
              )}
              {brandName && (
                <span className="rounded-full bg-navy px-2.5 py-1 font-bold text-neon">
                  {brandName}
                </span>
              )}
              {(minPrice || maxPrice) && (
                <span className="rounded-full bg-slate-200 px-2.5 py-1 font-semibold text-navy">
                  Giá: {minPrice || "0"} – {maxPrice || "∞"}
                </span>
              )}
              <button
                onClick={resetFilters}
                className="ml-auto inline-flex items-center gap-1 font-bold text-sport hover:underline"
              >
                <X className="h-3.5 w-3.5" /> Xóa bộ lọc
              </button>
            </div>
          )}
        </div>

        {/* Product Grid */}
        <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {loading ? (
            Array.from({ length: 8 }).map((_, i) => <ProductSkeleton key={i} />)
          ) : products.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-slate-200 bg-white py-16 text-center">
              <p className="text-lg font-bold text-navy">Không tìm thấy sản phẩm phù hợp</p>
              <p className="mt-1 text-sm text-slate-500">
                Hãy thử thay đổi bộ lọc thương hiệu hoặc tầm giá.
              </p>
              <button
                onClick={resetFilters}
                className="mt-4 rounded-xl bg-navy px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-neon"
              >
                Xem tất cả sản phẩm
              </button>
            </div>
          ) : (
            products.map((p) => <ProductCard key={p.id} product={p} />)
          )}
        </div>
      </div>
    </PageTransition>
  );
}
