import { useEffect, useState, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { SlidersHorizontal, X } from "lucide-react";
import { supabase } from "../../lib/supabase";
import ProductCard from "../../components/store/ProductCard";

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const q = searchParams.get("q") || "";
  const categorySlug = searchParams.get("category") || "";
  const brandSlug = searchParams.get("brand") || "";
  const sort = searchParams.get("sort") || "relevance";
  const dealsOnly = searchParams.get("deals") === "true";

  const [inStockOnly, setInStockOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState("");

  useEffect(() => {
    async function loadCatalog() {
      setLoading(true);
      const [{ data: p }, { data: c }, { data: b }] = await Promise.all([
        supabase
          .from("products")
          .select("*, brands(id, name, slug), categories(id, name, slug), product_variants(*), product_images(*)")
          .eq("is_active", true),
        supabase.from("categories").select("id, name, slug").eq("is_active", true).order("sort_order"),
        supabase.from("brands").select("id, name, slug").eq("is_active", true).order("name"),
      ]);
      setProducts(p ?? []);
      setCategories(c ?? []);
      setBrands(b ?? []);
      setLoading(false);
    }
    loadCatalog();
  }, []);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value) next.delete(key);
    else next.set(key, value);
    setSearchParams(next);
  };

  const clearAll = () => {
    setSearchParams({});
    setInStockOnly(false);
    setMaxPrice("");
  };

  const filteredProducts = useMemo(() => {
    let list = [...products];

    if (q.trim()) {
      const needle = q.toLowerCase();
      list = list.filter((p) =>
        `${p.name} ${p.description} ${p.brands?.name || ""} ${p.categories?.name || ""}`
          .toLowerCase()
          .includes(needle)
      );
    }

    if (categorySlug) {
      list = list.filter((p) => p.categories?.slug === categorySlug);
    }

    if (brandSlug) {
      list = list.filter((p) => p.brands?.slug === brandSlug);
    }

    if (dealsOnly) {
      list = list.filter((p) => Number(p.discount_percent || 0) > 0 || p.badge === "Sale");
    }

    if (inStockOnly) {
      list = list.filter((p) =>
        (p.product_variants ?? []).some((v) => v.is_active && v.stock_qty > 0)
      );
    }

    if (maxPrice && Number(maxPrice) > 0) {
      list = list.filter((p) => Number(p.selling_price) <= Number(maxPrice));
    }

    if (sort === "newest") {
      list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    } else if (sort === "price_asc") {
      list.sort((a, b) => Number(a.selling_price) - Number(b.selling_price));
    } else if (sort === "price_desc") {
      list.sort((a, b) => Number(b.selling_price) - Number(a.selling_price));
    }

    return list;
  }, [products, q, categorySlug, brandSlug, dealsOnly, inStockOnly, maxPrice, sort]);

  const FilterControls = (
    <div className="space-y-6">
      <div>
        <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-text-muted">
          Category
        </h3>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => updateParam("category", "")}
            className={`block w-full rounded-lg px-2.5 py-1.5 text-left text-sm ${
              !categorySlug ? "bg-accent-soft font-semibold text-info" : "text-text-secondary hover:text-text-primary"
            }`}
          >
            All Categories
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => updateParam("category", c.slug)}
              className={`block w-full rounded-lg px-2.5 py-1.5 text-left text-sm ${
                categorySlug === c.slug
                  ? "bg-accent-soft font-semibold text-info"
                  : "text-text-secondary hover:text-text-primary"
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-text-muted">
          Brand
        </h3>
        <select
          value={brandSlug}
          onChange={(e) => updateParam("brand", e.target.value)}
          className="min-h-[44px] w-full rounded-xl border border-border bg-bg-elevated px-3 text-sm text-text-primary focus:border-accent focus:outline-none"
        >
          <option value="">All Brands</option>
          {brands.map((b) => (
            <option key={b.id} value={b.slug}>{b.name}</option>
          ))}
        </select>
      </div>

      <div>
        <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-text-muted">
          Max Price (₹)
        </h3>
        <input
          type="number"
          placeholder="e.g. 5000"
          value={maxPrice}
          onChange={(e) => setMaxPrice(e.target.value)}
          className="min-h-[44px] w-full rounded-xl border border-border bg-bg-elevated px-3 text-sm text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none"
        />
      </div>

      <div className="space-y-2.5">
        <label className="flex min-h-[36px] cursor-pointer items-center gap-2.5 text-sm text-text-secondary">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
          />
          In Stock Only
        </label>
        <label className="flex min-h-[36px] cursor-pointer items-center gap-2.5 text-sm text-text-secondary">
          <input
            type="checkbox"
            checked={dealsOnly}
            onChange={(e) => updateParam("deals", e.target.checked ? "true" : "")}
          />
          Deals &amp; Discounts Only
        </label>
      </div>

      <button
        type="button"
        onClick={clearAll}
        className="min-h-[44px] w-full rounded-full border border-border bg-bg-elevated text-xs font-semibold text-text-secondary hover:border-border-strong hover:text-text-primary"
      >
        Reset All Filters
      </button>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-10 sm:px-6 lg:px-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-text-primary">
            {q ? `Search: "${q}"` : dealsOnly ? "Special Deals" : "Shop Electronics"}
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            {filteredProducts.length} product{filteredProducts.length === 1 ? "" : "s"} found
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-border bg-surface px-4 text-sm font-semibold text-text-primary lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" /> Filters
          </button>

          <select
            aria-label="Sort products"
            value={sort}
            onChange={(e) => updateParam("sort", e.target.value)}
            className="min-h-[44px] rounded-full border border-border bg-surface px-4 text-sm text-text-primary focus:border-accent focus:outline-none"
          >
            <option value="relevance">Sort: Relevance</option>
            <option value="newest">Sort: Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-24 rounded-2xl border border-border bg-surface p-5">
            {FilterControls}
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {loading ? (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="h-80 animate-pulse rounded-2xl border border-border bg-surface" />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-bg-elevated p-12 text-center">
              <p className="text-base font-semibold text-text-primary">No products match these filters</p>
              <p className="mt-1 text-sm text-text-secondary">
                Try clearing your search or adjusting price and category filters.
              </p>
              <button
                type="button"
                onClick={clearAll}
                className="mt-5 inline-flex min-h-[44px] items-center rounded-full bg-accent px-6 text-sm font-semibold text-white hover:bg-accent-hover"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
              {filteredProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex justify-end lg:hidden" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-black/75" onClick={() => setMobileFiltersOpen(false)} />
          <div className="relative z-10 h-full w-80 overflow-y-auto border-l border-border bg-bg-elevated p-5">
            <div className="mb-5 flex items-center justify-between border-b border-border pb-3">
              <h2 className="font-display text-lg font-bold text-text-primary">Filters</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full text-text-secondary"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {FilterControls}
          </div>
        </div>
      )}
    </div>
  );
}
