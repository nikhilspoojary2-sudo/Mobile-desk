import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Truck,
  ShieldCheck,
  RotateCcw,
  Headphones,
  FileText,
  Award,
  MapPin,
  Cpu,
} from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useStore } from "../../context/StoreContext";
import { formatINR } from "../../lib/format";
import ProductCard from "../../components/store/ProductCard";

export default function HomePage() {
  const { websiteSettings, shippingSettings } = useStore();
  const [heroBanner, setHeroBanner] = useState(null);
  const [careBanner, setCareBanner] = useState(null);
  const [categories, setCategories] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [newArrivals, setNewArrivals] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadHome() {
      setLoading(true);
      const [{ data: banners }, { data: cats }, { data: prods }] = await Promise.all([
        supabase
          .from("banners")
          .select("*")
          .eq("is_active", true)
          .order("sort_order"),
        supabase
          .from("categories")
          .select("*")
          .eq("is_active", true)
          .is("parent_id", null)
          .order("sort_order")
          .limit(6),
        supabase
          .from("products")
          .select("*, brands(name), categories(name), product_variants(*), product_images(*)")
          .eq("is_active", true)
          .order("created_at", { ascending: false })
          .limit(12),
      ]);

      const allBanners = banners ?? [];
      setHeroBanner(allBanners.find((b) => b.placement === "hero") || null);
      setCareBanner(allBanners.find((b) => b.placement === "care_banner") || null);
      setCategories(cats ?? []);

      const allProds = prods ?? [];
      setFeatured(allProds.filter((p) => p.is_featured).slice(0, 4));
      setNewArrivals(allProds.slice(0, 4));
      setLoading(false);
    }

    loadHome();
  }, []);

  const freeThreshold = Number(shippingSettings?.free_shipping_threshold ?? 999);
  const returnDays = Number(websiteSettings?.return_window_days ?? 7);

  return (
    <div>
      {/* 1. Product-Led Hero */}
      <section className="relative overflow-hidden border-b border-border/60 py-12 sm:py-16 lg:py-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-[-5%] top-[-15%] h-[440px] w-[440px] rounded-full bg-[radial-gradient(circle,rgba(40,100,240,0.24)_0%,rgba(16,45,99,0.08)_45%,transparent_70%)] blur-2xl"
        />
        <div className="mx-auto grid max-w-[1360px] items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-10">
          <div className="lg:col-span-6">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-info">
              {heroBanner?.eyebrow || "MOBILEDESK INDIA · CURATED TECH"}
            </p>
            <h1 className="font-display text-4xl font-bold leading-[1.05] tracking-tight text-text-primary sm:text-5xl lg:text-[56px]">
              {heroBanner?.title || "Upgrade Your Everyday Tech."}
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-text-secondary sm:text-lg">
              {heroBanner?.subtitle ||
                "Precision smartphones, ANC audio, wearables, and GaN charging gear with Pan-India delivery and GST-compliant invoicing."}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to={heroBanner?.cta_url || "/shop"}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-accent px-7 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent-hover active:bg-accent-pressed"
              >
                {heroBanner?.cta_label || "Shop Now"}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/shop?deals=true"
                className="inline-flex min-h-[44px] items-center rounded-full border border-border bg-surface px-7 py-3 text-sm font-semibold text-text-primary transition-colors hover:border-border-strong hover:bg-surface-raised"
              >
                Explore Deals
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative overflow-hidden rounded-2xl border border-border bg-surface">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(40,100,240,0.18)_0%,transparent_70%)]"
              />
              <img
                src={
                  heroBanner?.image_url ||
                  "/images/banners/hero-banner.jpg"
                }
                alt={heroBanner?.title || "Mobiledesk Featured Electronics"}
                className="relative aspect-[16/10] w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Truthful 4-Item Trust Strip */}
      <section className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6 lg:px-10">
        <div className="grid grid-cols-2 gap-4 rounded-2xl border border-border bg-bg-elevated p-5 lg:grid-cols-4 lg:divide-x lg:divide-border">
          <div className="flex items-start gap-3 lg:pr-4">
            <Truck className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
            <div>
              <h2 className="text-sm font-semibold text-text-primary">Free Shipping</h2>
              <p className="mt-0.5 text-xs text-text-secondary">
                On orders above {formatINR(freeThreshold)}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 lg:px-4">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
            <div>
              <h2 className="text-sm font-semibold text-text-primary">Secure Checkout</h2>
              <p className="mt-0.5 text-xs text-text-secondary">
                Verified INR pricing &amp; GST invoices
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 lg:px-4">
            <RotateCcw className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
            <div>
              <h2 className="text-sm font-semibold text-text-primary">{returnDays}-Day Returns</h2>
              <p className="mt-0.5 text-xs text-text-secondary">
                Subject to return policy eligibility
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 lg:pl-4">
            <Headphones className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
            <div>
              <h2 className="text-sm font-semibold text-text-primary">Dedicated Support</h2>
              <p className="mt-0.5 text-xs text-text-secondary">
                WhatsApp, email &amp; contact form
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Shop by Category */}
      <section className="mx-auto max-w-[1360px] px-4 py-10 sm:px-6 lg:px-10">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold tracking-tight text-text-primary">
            Shop by Category
          </h2>
          <Link to="/categories" className="text-sm font-semibold text-info hover:underline">
            View All →
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/shop?category=${cat.slug}`}
              className="group flex flex-col justify-between rounded-2xl border border-border bg-surface p-4 transition-colors hover:border-accent hover:bg-surface-raised"
            >
              <div className="mb-3 flex aspect-square items-center justify-center rounded-xl bg-bg-elevated p-3">
                {cat.image_url ? (
                  <img src={cat.image_url} alt={cat.name} className="h-full w-full object-contain" />
                ) : (
                  <Cpu className="h-9 w-9 text-accent transition-transform group-hover:scale-110" />
                )}
              </div>
              <p className="text-center text-sm font-semibold text-text-primary">{cat.name}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* 4. Featured Products */}
      <section className="mx-auto max-w-[1360px] px-4 py-10 sm:px-6 lg:px-10">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold tracking-tight text-text-primary">
            Featured Products
          </h2>
          <Link to="/shop" className="text-sm font-semibold text-info hover:underline">
            Shop All →
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-80 animate-pulse rounded-2xl border border-border bg-surface" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* 5. Brand Care / Protection Campaign Banner */}
      <section className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6 lg:px-10">
        <div className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-r from-[#0D131E] via-[#10264E]/60 to-[#0D131E] p-6 sm:p-10">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-info">
                {careBanner?.eyebrow || "MOBILEDESK CARE"}
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold text-text-primary sm:text-3xl">
                {careBanner?.title || "Genuine Warranty & Hassle-Free Replacement"}
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-text-secondary sm:text-base">
                {careBanner?.subtitle ||
                  websiteSettings?.return_policy_summary ||
                  "Every product ships with verified brand warranty and a 7-day return window."}
              </p>
              <Link
                to={careBanner?.cta_url || "/support"}
                className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-accent px-6 text-sm font-semibold text-white hover:bg-accent-hover"
              >
                {careBanner?.cta_label || "Learn More"}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="lg:col-span-5">
              <img
                src={
                  careBanner?.image_url ||
                  "/images/banners/care-banner.jpg"
                }
                alt={careBanner?.title || "Mobiledesk Care"}
                className="w-full rounded-xl border border-border object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 6. New Arrivals */}
      <section className="mx-auto max-w-[1360px] px-4 py-10 sm:px-6 lg:px-10">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold tracking-tight text-text-primary">
            New Arrivals
          </h2>
          <Link to="/shop?sort=newest" className="text-sm font-semibold text-info hover:underline">
            Explore New →
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {newArrivals.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* 7. Secondary Benefit Cards */}
      <section className="mx-auto max-w-[1360px] px-4 pb-16 pt-6 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-border bg-surface p-5">
            <Award className="h-6 w-6 text-accent" />
            <h3 className="mt-3 font-display text-base font-bold text-text-primary">
              100% Authentic Tech
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-text-secondary">
              Sourced directly from authorized wholesalers and stocked in our own inventory.
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-surface p-5">
            <FileText className="h-6 w-6 text-accent" />
            <h3 className="mt-3 font-display text-base font-bold text-text-primary">
              GST-Compliant Invoices
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-text-secondary">
              Clear CGST/SGST or IGST tax breakdown generated for every order.
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-surface p-5">
            <MapPin className="h-6 w-6 text-accent" />
            <h3 className="mt-3 font-display text-base font-bold text-text-primary">
              Live Order Tracking
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-text-secondary">
              Follow every stage from packing to courier dispatch and doorstep delivery.
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-surface p-5">
            <Headphones className="h-6 w-6 text-accent" />
            <h3 className="mt-3 font-display text-base font-bold text-text-primary">
              WhatsApp &amp; Email Help
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-text-secondary">
              Reach our support team quickly for product queries, orders, or returns.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
