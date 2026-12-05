import { useState, useEffect, useRef } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Search, User, Heart, ShoppingBag, Menu, X } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useStore } from "../../context/StoreContext";
import { useAuth } from "../../context/AuthContext";
import { formatINR } from "../../lib/format";

const NAV_LINKS = [
  { to: "/", label: "Home" },
  { to: "/shop", label: "Shop" },
  { to: "/categories", label: "Categories" },
  { to: "/shop?sort=newest", label: "New Arrivals" },
  { to: "/shop?deals=true", label: "Deals" },
  { to: "/support", label: "Support" },
];

export default function StoreHeader() {
  const { websiteSettings, cartCount, setCartDrawerOpen, wishlist } = useStore();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState({ products: [], categories: [], brands: [] });
  const searchInputRef = useRef(null);

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 50);
    }
  }, [searchOpen]);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setSuggestions({ products: [], categories: [], brands: [] });
      return;
    }

    const timer = setTimeout(async () => {
      const [{ data: prods }, { data: cats }, { data: brs }] = await Promise.all([
        supabase
          .from("products")
          .select("id, name, slug, selling_price")
          .eq("is_active", true)
          .ilike("name", `%${q}%`)
          .limit(5),
        supabase
          .from("categories")
          .select("id, name, slug")
          .eq("is_active", true)
          .ilike("name", `%${q}%`)
          .limit(3),
        supabase
          .from("brands")
          .select("id, name, slug")
          .eq("is_active", true)
          .ilike("name", `%${q}%`)
          .limit(3),
      ]);
      setSuggestions({
        products: prods ?? [],
        categories: cats ?? [],
        brands: brs ?? [],
      });
    }, 200);

    return () => clearTimeout(timer);
  }, [query]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearchOpen(false);
    navigate(`/shop?q=${encodeURIComponent(query.trim())}`);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-bg-elevated/90 backdrop-blur-md">
      <div className="mx-auto flex h-[68px] max-w-[1360px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
        {/* Left: Mobile Menu + Brand */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open menu"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface text-text-primary lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>

          <Link
            to="/"
            className="flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-text-primary"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-sm font-bold text-white">
              M
            </span>
            <span>{websiteSettings?.store_name || "Mobiledesk"}</span>
          </Link>
        </div>

        {/* Center: Desktop Navigation */}
        <nav aria-label="Main navigation" className="hidden items-center gap-7 text-sm font-medium lg:flex">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.label}
              to={link.to}
              end={link.to === "/"}
              className={({ isActive }) =>
                `transition-colors ${
                  isActive ? "text-text-primary font-semibold" : "text-text-secondary hover:text-text-primary"
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        {/* Right: Utility Icons */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-label="Search products"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-surface hover:text-text-primary"
          >
            <Search className="h-5 w-5" />
          </button>

          <Link
            to="/wishlist"
            aria-label={`Wishlist (${wishlist.length} items)`}
            className="relative inline-flex h-11 w-11 items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-surface hover:text-text-primary"
          >
            <Heart className="h-5 w-5" />
            {wishlist.length > 0 && (
              <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-white">
                {wishlist.length}
              </span>
            )}
          </Link>

          <Link
            to={user ? "/account" : "/auth"}
            aria-label={user ? "My Account" : "Sign In"}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-surface hover:text-text-primary"
          >
            <User className="h-5 w-5" />
          </Link>

          <button
            type="button"
            onClick={() => setCartDrawerOpen(true)}
            aria-label={`Shopping cart (${cartCount} items)`}
            className="relative inline-flex h-11 items-center gap-2 rounded-full border border-border bg-surface px-3.5 text-sm font-semibold text-text-primary transition-colors hover:border-border-strong hover:bg-surface-raised"
          >
            <ShoppingBag className="h-4 w-4 text-accent" />
            <span>{cartCount}</span>
          </button>
        </div>
      </div>

      {/* Expandable Search Panel with Autocomplete */}
      {searchOpen && (
        <div
          className="border-t border-border bg-bg-elevated px-4 py-4 sm:px-6 lg:px-10"
          onKeyDown={(e) => {
            if (e.key === "Escape") setSearchOpen(false);
          }}
        >
          <div className="mx-auto max-w-3xl">
            <form onSubmit={handleSearchSubmit} className="relative flex items-center gap-2">
              <Search className="pointer-events-none absolute left-4 h-4 w-4 text-text-muted" />
              <input
                ref={searchInputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search smartphones, headphones, chargers, brands..."
                aria-label="Search Mobiledesk catalog"
                className="min-h-[44px] w-full rounded-full border border-border bg-surface pl-11 pr-4 text-sm text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-text-secondary hover:bg-surface"
              >
                <X className="h-5 w-5" />
              </button>
            </form>

            {query.trim().length >= 2 && (
              <div className="mt-3 rounded-2xl border border-border bg-surface p-4">
                {suggestions.products.length === 0 &&
                suggestions.categories.length === 0 &&
                suggestions.brands.length === 0 ? (
                  <p className="text-sm text-text-muted">No matching products or categories found.</p>
                ) : (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {suggestions.products.length > 0 && (
                      <div>
                        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                          Products
                        </p>
                        <ul className="space-y-1">
                          {suggestions.products.map((p) => (
                            <li key={p.id}>
                              <Link
                                to={`/product/${p.slug}`}
                                onClick={() => setSearchOpen(false)}
                                className="flex items-center justify-between rounded-xl px-3 py-2 text-sm hover:bg-surface-raised"
                              >
                                <span className="truncate text-text-primary">{p.name}</span>
                                <span className="ml-2 shrink-0 font-semibold text-info">
                                  {formatINR(p.selling_price)}
                                </span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {(suggestions.categories.length > 0 || suggestions.brands.length > 0) && (
                      <div className="space-y-3">
                        {suggestions.categories.length > 0 && (
                          <div>
                            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                              Categories
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {suggestions.categories.map((c) => (
                                <Link
                                  key={c.id}
                                  to={`/shop?category=${c.slug}`}
                                  onClick={() => setSearchOpen(false)}
                                  className="rounded-full border border-border bg-bg-elevated px-3 py-1 text-xs font-medium text-text-secondary hover:border-accent hover:text-text-primary"
                                >
                                  {c.name}
                                </Link>
                              ))}
                            </div>
                          </div>
                        )}
                        {suggestions.brands.length > 0 && (
                          <div>
                            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                              Brands
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {suggestions.brands.map((b) => (
                                <Link
                                  key={b.id}
                                  to={`/shop?brand=${b.slug}`}
                                  onClick={() => setSearchOpen(false)}
                                  className="rounded-full border border-border bg-bg-elevated px-3 py-1 text-xs font-medium text-text-secondary hover:border-accent hover:text-text-primary"
                                >
                                  {b.name}
                                </Link>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-black/75"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 flex w-72 flex-col border-r border-border bg-bg-elevated p-5">
            <div className="mb-6 flex items-center justify-between">
              <span className="font-display text-lg font-bold text-text-primary">
                {websiteSettings?.store_name || "Mobiledesk"}
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full text-text-secondary hover:bg-surface"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex flex-col space-y-1">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.label}
                  to={link.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex min-h-[44px] items-center rounded-xl px-3 text-sm font-medium text-text-secondary hover:bg-surface hover:text-text-primary"
                >
                  {link.label}
                </Link>
              ))}
              <Link
                to="/track"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center rounded-xl px-3 text-sm font-medium text-text-secondary hover:bg-surface hover:text-text-primary"
              >
                Track Order
              </Link>
              <Link
                to={user ? "/account" : "/auth"}
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center rounded-xl px-3 text-sm font-medium text-info hover:bg-surface"
              >
                {user ? "My Account" : "Sign In / Register"}
              </Link>
            </nav>
          </div>
        </div>
      )}
    </header>
  );
}
