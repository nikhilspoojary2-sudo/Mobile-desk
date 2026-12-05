import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import {
  Heart,
  ShoppingBag,
  ShieldCheck,
  Truck,
  RotateCcw,
  Star,
  Upload,
  CheckCircle2,
  X,
} from "lucide-react";
import { supabase, uploadStorageFile } from "../../lib/supabase";
import { useStore } from "../../context/StoreContext";
import { useAuth } from "../../context/AuthContext";
import { formatINR, formatDate } from "../../lib/format";

export default function ProductDetailPage() {
  const { slug } = useParams();
  const { addToCart, wishlist, toggleWishlist, websiteSettings, shippingSettings } = useStore();
  const { user, profile } = useAuth();

  const [product, setProduct] = useState(null);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [activeImage, setActiveImage] = useState("");
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState("");
  const [revComment, setRevComment] = useState("");
  const [revPhotos, setRevPhotos] = useState([]);
  const [submittingRev, setSubmittingRev] = useState(false);

  const loadProduct = async () => {
    setLoading(true);
    const { data: p } = await supabase
      .from("products")
      .select("*, brands(name, slug), categories(name, slug), product_variants(*), product_images(*)")
      .eq("slug", slug)
      .eq("is_active", true)
      .maybeSingle();

    if (p) {
      setProduct(p);
      const variants = (p.product_variants ?? []).filter((v) => v.is_active);
      const firstAvail = variants.find((v) => v.stock_qty > 0) || variants[0] || null;
      setSelectedVariant(firstAvail);

      const imgs = p.product_images ?? [];
      const firstImg =
        imgs.find((i) => i.is_primary)?.image_url ||
        imgs[0]?.image_url ||
        "https://placehold.co/600x600/111823/7F8B9D?text=Mobiledesk";
      setActiveImage(firstImg);

      const { data: revs } = await supabase
        .from("reviews")
        .select("*")
        .eq("product_id", p.id)
        .eq("is_approved", true)
        .order("created_at", { ascending: false });
      setReviews(revs ?? []);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadProduct();
  }, [slug]);

  const handleSelectVariant = (variant) => {
    setSelectedVariant(variant);
    const variantImgs = (product?.product_images ?? []).filter(
      (i) => i.variant_id === variant.id
    );
    if (variantImgs.length > 0) {
      setActiveImage(variantImgs[0].image_url);
    }
  };

  const handlePhotoUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    try {
      const urls = await Promise.all(
        files.map((f) => uploadStorageFile("review-photos", f, product.id))
      );
      setRevPhotos((prev) => [...prev, ...urls]);
    } catch (err) {
      alert(`Photo upload failed: ${err.message}`);
    }
  };

  const submitReview = async (e) => {
    e.preventDefault();
    if (!user || !product) return;
    setSubmittingRev(true);
    try {
      const { error } = await supabase.from("reviews").insert({
        product_id: product.id,
        user_id: user.id,
        reviewer_name: profile?.full_name || user.email?.split("@")[0] || "Customer",
        rating: Number(revRating),
        title: revTitle.trim() || null,
        comment: revComment.trim(),
        photos: revPhotos,
        is_verified_purchase: true,
        is_approved: true,
      });
      if (error) throw error;
      setRevTitle("");
      setRevComment("");
      setRevPhotos([]);
      await loadProduct();
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmittingRev(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-[1360px] px-4 py-16 text-sm text-text-muted sm:px-6 lg:px-10">
        Loading product details...
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-[1360px] px-4 py-16 text-center sm:px-6 lg:px-10">
        <h1 className="font-display text-2xl font-bold text-text-primary">Product Not Found</h1>
        <Link
          to="/shop"
          className="mt-5 inline-flex min-h-[44px] items-center rounded-full bg-accent px-6 text-sm font-semibold text-white"
        >
          Back to Shop
        </Link>
      </div>
    );
  }

  const variants = (product.product_variants ?? []).filter((v) => v.is_active);
  const images = product.product_images ?? [];
  const price = Number(selectedVariant?.selling_price ?? product.selling_price ?? 0);
  const mrp = Number(selectedVariant?.mrp ?? product.mrp ?? 0);
  const discount = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
  const gstRate = Number(product.gst_rate ?? 18);
  const baseTaxable = price / (1 + gstRate / 100);
  const gstAmount = price - baseTaxable;
  const stockQty = Number(selectedVariant?.stock_qty ?? 0);
  const isWishlisted = wishlist.includes(product.id);
  const avgRating =
    reviews.length > 0
      ? reviews.reduce((s, r) => s + Number(r.rating), 0) / reviews.length
      : 0;

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-10 sm:px-6 lg:px-10">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 text-xs text-text-muted">
        <Link to="/" className="hover:text-text-primary">Home</Link>
        <span>/</span>
        <Link to="/shop" className="hover:text-text-primary">Shop</Link>
        {product.categories && (
          <>
            <span>/</span>
            <Link to={`/shop?category=${product.categories.slug}`} className="hover:text-text-primary">
              {product.categories.name}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-text-secondary">{product.name}</span>
      </nav>

      {/* Main 2-Column PDP */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Gallery */}
        <div className="lg:col-span-6">
          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            aria-label="Zoom product image"
            className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-2xl border border-border bg-surface p-6"
          >
            <img
              src={activeImage}
              alt={product.name}
              className="h-full w-full object-contain"
            />
          </button>

          {images.length > 1 && (
            <div className="mt-3 flex flex-wrap gap-3">
              {images.map((img) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveImage(img.image_url)}
                  className={`h-16 w-16 overflow-hidden rounded-xl border bg-surface p-1.5 ${
                    activeImage === img.image_url ? "border-accent" : "border-border"
                  }`}
                >
                  <img src={img.image_url} alt={product.name} className="h-full w-full object-contain" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info & Actions */}
        <div className="lg:col-span-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-info">
            {product.brands?.name || "Mobiledesk"}
          </p>
          <h1 className="mt-1.5 font-display text-3xl font-bold text-text-primary">
            {product.name}
          </h1>

          {reviews.length > 0 && (
            <div className="mt-2 flex items-center gap-2 text-sm">
              <span className="inline-flex items-center gap-1 rounded-full bg-warning/15 px-2.5 py-0.5 text-xs font-semibold text-warning">
                <Star className="h-3.5 w-3.5 fill-warning" /> {avgRating.toFixed(1)}
              </span>
              <span className="text-xs text-text-secondary">({reviews.length} reviews)</span>
            </div>
          )}

          {/* Pricing + GST Breakdown */}
          <div className="mt-5 rounded-2xl border border-border bg-surface p-4">
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="font-display text-3xl font-bold text-text-primary">
                {formatINR(price)}
              </span>
              {mrp > price && (
                <>
                  <span className="text-base text-text-muted line-through">{formatINR(mrp)}</span>
                  <span className="rounded-full bg-success/15 px-2.5 py-0.5 text-xs font-semibold text-success">
                    Save {discount}%
                  </span>
                </>
              )}
            </div>
            <p className="mt-1.5 text-xs text-text-muted">
              Inclusive of {gstRate}% GST (Taxable: {formatINR(baseTaxable)} + GST: {formatINR(gstAmount)})
              {product.hsn_code ? ` · HSN: ${product.hsn_code}` : ""}
            </p>
          </div>

          {/* Variants */}
          {variants.length > 0 && (
            <div className="mt-6">
              <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-text-muted">
                Select Variant {selectedVariant ? `— SKU: ${selectedVariant.sku}` : ""}
              </p>
              <div className="flex flex-wrap gap-2.5">
                {variants.map((v) => {
                  const active = selectedVariant?.id === v.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => handleSelectVariant(v)}
                      className={`min-h-[44px] rounded-xl border px-4 py-2 text-left text-xs transition-colors ${
                        active
                          ? "border-accent bg-accent-soft text-text-primary"
                          : "border-border bg-surface text-text-secondary hover:border-border-strong"
                      }`}
                    >
                      <div className="font-semibold">{v.variant_name}</div>
                      <div className="text-[11px] text-text-muted">
                        {[v.color, v.storage, v.ram].filter(Boolean).join(" · ") || formatINR(v.selling_price)}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Stock Availability */}
          <div className="mt-4">
            {stockQty > 0 ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-success">
                <CheckCircle2 className="h-4 w-4" />
                In Stock ({stockQty} units available)
              </span>
            ) : (
              <span className="text-xs font-semibold text-danger">Currently Out of Stock</span>
            )}
          </div>

          {/* CTA Buttons */}
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={!selectedVariant || stockQty <= 0}
              onClick={() =>
                addToCart({
                  productId: product.id,
                  variantId: selectedVariant.id,
                  slug: product.slug,
                  productName: product.name,
                  variantName: selectedVariant.variant_name,
                  sku: selectedVariant.sku,
                  price,
                  mrp,
                  gstRate,
                  stockQty,
                  image: activeImage,
                })
              }
              className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full bg-accent px-8 text-sm font-semibold text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ShoppingBag className="h-4 w-4" />
              {stockQty > 0 ? "Add to Bag" : "Out of Stock"}
            </button>

            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              aria-label="Toggle wishlist"
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-border bg-surface px-5 text-sm font-semibold text-text-primary hover:border-border-strong"
            >
              <Heart className={`h-4 w-4 ${isWishlisted ? "fill-danger text-danger" : ""}`} />
              {isWishlisted ? "Saved" : "Wishlist"}
            </button>
          </div>

          {/* Delivery & Warranty */}
          <div className="mt-6 grid grid-cols-1 gap-3 rounded-2xl border border-border bg-bg-elevated p-4 text-xs text-text-secondary sm:grid-cols-3">
            <div className="flex items-center gap-2">
              <Truck className="h-4 w-4 shrink-0 text-accent" />
              <span>Est. {shippingSettings?.estimated_delivery_days || "3-6 business days"}</span>
            </div>
            <div className="flex items-center gap-2">
              <RotateCcw className="h-4 w-4 shrink-0 text-accent" />
              <span>{websiteSettings?.return_window_days || 7}-Day Returns</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0 text-accent" />
              <span>{product.warranty || "Standard Warranty"}</span>
            </div>
          </div>

          <p className="mt-6 text-sm leading-relaxed text-text-secondary">{product.description}</p>

          {/* Specifications */}
          {product.specifications && Object.keys(product.specifications).length > 0 && (
            <div className="mt-6">
              <h2 className="mb-3 font-display text-base font-bold text-text-primary">
                Technical Specifications
              </h2>
              <dl className="divide-y divide-border rounded-2xl border border-border bg-surface text-sm">
                {Object.entries(product.specifications).map(([k, v]) => (
                  <div key={k} className="grid grid-cols-3 gap-4 px-4 py-3">
                    <dt className="font-medium capitalize text-text-muted">{k.replace(/_/g, " ")}</dt>
                    <dd className="col-span-2 text-text-primary">{String(v)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>

      {/* Reviews & Customer Photos */}
      <section className="mt-14 border-t border-border pt-10">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h2 className="font-display text-2xl font-bold text-text-primary">
              Customer Reviews ({reviews.length})
            </h2>
            {reviews.length === 0 ? (
              <p className="mt-3 text-sm text-text-muted">No reviews yet. Be the first to review!</p>
            ) : (
              <div className="mt-5 space-y-4">
                {reviews.map((r) => (
                  <div key={r.id} className="rounded-2xl border border-border bg-surface p-5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-text-primary">{r.reviewer_name}</span>
                        {r.is_verified_purchase && (
                          <span className="rounded-full bg-success/15 px-2 py-0.5 text-[11px] font-semibold text-success">
                            Verified Purchase
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-text-muted">{formatDate(r.created_at)}</span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-1 text-warning">
                      {Array.from({ length: r.rating }).map((_, idx) => (
                        <Star key={idx} className="h-3.5 w-3.5 fill-warning" />
                      ))}
                    </div>
                    {r.title && <p className="mt-2 text-sm font-semibold text-text-primary">{r.title}</p>}
                    <p className="mt-1 text-sm text-text-secondary">{r.comment}</p>
                    {Array.isArray(r.photos) && r.photos.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {r.photos.map((url, idx) => (
                          <img
                            key={idx}
                            src={url}
                            alt="Customer review"
                            className="h-16 w-16 rounded-xl border border-border object-cover"
                          />
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-border bg-surface p-6">
              <h3 className="font-display text-lg font-bold text-text-primary">Write a Review</h3>
              {!user ? (
                <p className="mt-2 text-sm text-text-secondary">
                  Please{" "}
                  <Link to="/auth" className="font-semibold text-info hover:underline">
                    sign in
                  </Link>{" "}
                  to submit a rating and upload photos.
                </p>
              ) : (
                <form onSubmit={submitReview} className="mt-4 space-y-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-text-secondary">Rating</label>
                    <select
                      value={revRating}
                      onChange={(e) => setRevRating(e.target.value)}
                      className="min-h-[44px] w-full rounded-xl border border-border bg-bg-elevated px-3 text-sm text-text-primary"
                    >
                      {[5, 4, 3, 2, 1].map((n) => (
                        <option key={n} value={n}>{n} Star{n > 1 ? "s" : ""}</option>
                      ))}
                    </select>
                  </div>
                  <input
                    type="text"
                    placeholder="Review headline (optional)"
                    value={revTitle}
                    onChange={(e) => setRevTitle(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-border bg-bg-elevated px-3.5 text-sm text-text-primary"
                  />
                  <textarea
                    required
                    rows={3}
                    placeholder="Share your experience with this product..."
                    value={revComment}
                    onChange={(e) => setRevComment(e.target.value)}
                    className="w-full rounded-xl border border-border bg-bg-elevated p-3.5 text-sm text-text-primary"
                  />
                  <div>
                    <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border border-border bg-bg-elevated px-4 text-xs font-semibold text-text-primary">
                      <Upload className="h-4 w-4" /> Add Photos
                      <input type="file" accept="image/*" multiple className="hidden" onChange={handlePhotoUpload} />
                    </label>
                    {revPhotos.length > 0 && (
                      <p className="mt-1.5 text-xs text-success">{revPhotos.length} photo(s) attached</p>
                    )}
                  </div>
                  <button
                    type="submit"
                    disabled={submittingRev}
                    className="min-h-[44px] w-full rounded-full bg-accent px-5 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
                  >
                    {submittingRev ? "Submitting..." : "Submit Review"}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Lightbox */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
          onClick={() => setLightboxOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <button
            type="button"
            aria-label="Close zoom"
            className="absolute right-5 top-5 inline-flex h-11 w-11 items-center justify-center rounded-full bg-surface text-text-primary"
          >
            <X className="h-5 w-5" />
          </button>
          <img src={activeImage} alt={product.name} className="max-h-[85vh] max-w-full object-contain" />
        </div>
      )}
    </div>
  );
}
