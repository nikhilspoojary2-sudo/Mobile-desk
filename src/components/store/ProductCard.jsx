import { Link } from "react-router-dom";
import { Heart, ShoppingBag, Star } from "lucide-react";
import { useStore } from "../../context/StoreContext";
import { formatINR } from "../../lib/format";

const BADGE_CLASS = {
  "New": "bg-info/20 text-info border-info/30",
  "Best Seller": "bg-warning/20 text-warning border-warning/30",
  "Sale": "bg-success/20 text-success border-success/30",
};

export default function ProductCard({ product }) {
  const { addToCart, wishlist, toggleWishlist } = useStore();

  const variants = (product.product_variants ?? []).filter((v) => v.is_active);
  const defaultVariant = variants.find((v) => v.stock_qty > 0) || variants[0];
  const totalStock = variants.reduce((s, v) => s + Number(v.stock_qty || 0), 0);
  const isOutOfStock = totalStock <= 0;

  const images = product.product_images ?? [];
  const primaryImg =
    images.find((i) => i.is_primary)?.image_url ||
    images[0]?.image_url ||
    "https://placehold.co/400x400/111823/7F8B9D?text=Mobiledesk";

  const sellingPrice = Number(defaultVariant?.selling_price ?? product.selling_price ?? 0);
  const mrp = Number(defaultVariant?.mrp ?? product.mrp ?? 0);
  const discount =
    mrp > sellingPrice ? Math.round(((mrp - sellingPrice) / mrp) * 100) : 0;

  const isWishlisted = wishlist.includes(product.id);

  const handleQuickAdd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!defaultVariant || isOutOfStock) return;
    addToCart({
      productId: product.id,
      variantId: defaultVariant.id,
      slug: product.slug,
      productName: product.name,
      variantName: defaultVariant.variant_name,
      sku: defaultVariant.sku,
      price: sellingPrice,
      mrp,
      gstRate: Number(product.gst_rate ?? 18),
      stockQty: defaultVariant.stock_qty,
      image: primaryImg,
    });
  };

  return (
    <article className="group relative flex flex-col rounded-2xl border border-border bg-surface p-3.5 transition-colors hover:border-border-strong hover:bg-surface-raised">
      {/* Wishlist toggle (separate action from card link) */}
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          toggleWishlist(product.id);
        }}
        aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
        className="absolute right-5 top-5 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-bg-elevated/80 text-text-secondary backdrop-blur-sm transition-colors hover:text-danger"
      >
        <Heart className={`h-4 w-4 ${isWishlisted ? "fill-danger text-danger" : ""}`} />
      </button>

      {/* Card Navigation Link */}
      <Link to={`/product/${product.slug}`} className="flex flex-1 flex-col">
        <div className="relative mb-3.5 flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-bg-elevated p-4">
          {product.badge && (
            <span
              className={`absolute left-3 top-3 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                BADGE_CLASS[product.badge] || "border-border bg-surface-soft text-text-secondary"
              }`}
            >
              {product.badge}
            </span>
          )}
          <img
            src={primaryImg}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </div>

        <p className="text-[11px] font-medium uppercase tracking-wider text-text-muted">
          {product.brands?.name || product.categories?.name || "Mobiledesk"}
        </p>

        <h3 className="mt-1 line-clamp-2 text-sm font-semibold leading-snug text-text-primary group-hover:text-info">
          {product.name}
        </h3>

        {product.avg_rating > 0 && (
          <div className="mt-1.5 flex items-center gap-1 text-xs text-warning">
            <Star className="h-3.5 w-3.5 fill-warning" />
            <span className="font-semibold text-text-primary">{Number(product.avg_rating).toFixed(1)}</span>
          </div>
        )}
      </Link>

      {/* Price + Separate Quick Add */}
      <div className="mt-3 flex items-end justify-between gap-2 pt-2">
        <div>
          <div className="flex items-baseline gap-2">
            <span className="text-base font-bold text-text-primary">
              {formatINR(sellingPrice)}
            </span>
            {discount > 0 && (
              <span className="text-xs font-semibold text-success">{discount}% off</span>
            )}
          </div>
          {mrp > sellingPrice && (
            <span className="text-xs text-text-muted line-through">{formatINR(mrp)}</span>
          )}
        </div>

        <button
          type="button"
          onClick={handleQuickAdd}
          disabled={!defaultVariant || isOutOfStock}
          aria-label={isOutOfStock ? `${product.name} out of stock` : `Quick add ${product.name} to bag`}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-white transition-colors hover:bg-accent-hover active:bg-accent-pressed disabled:cursor-not-allowed disabled:bg-surface-soft disabled:text-text-muted"
        >
          <ShoppingBag className="h-4 w-4" />
        </button>
      </div>
    </article>
  );
}
