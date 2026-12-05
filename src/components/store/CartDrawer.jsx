import { Link } from "react-router-dom";
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight } from "lucide-react";
import { useStore } from "../../context/StoreContext";
import { formatINR } from "../../lib/format";

export default function CartDrawer() {
  const {
    cart,
    cartCount,
    cartSubtotal,
    cartDrawerOpen,
    setCartDrawerOpen,
    updateCartQuantity,
    removeFromCart,
    shippingSettings,
  } = useStore();

  if (!cartDrawerOpen) return null;

  const threshold = Number(shippingSettings?.free_shipping_threshold ?? 999);
  const remainingForFree = Math.max(0, threshold - cartSubtotal);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Cart"
      onKeyDown={(e) => {
        if (e.key === "Escape") setCartDrawerOpen(false);
      }}
    >
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-sm"
        onClick={() => setCartDrawerOpen(false)}
        aria-hidden="true"
      />
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-border bg-bg-elevated shadow-2xl">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-text-primary">
            <ShoppingBag className="h-5 w-5 text-accent" />
            Your Bag ({cartCount})
          </h2>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            aria-label="Close cart"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-text-secondary hover:bg-surface hover:text-text-primary"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Free shipping progress */}
        <div className="border-b border-border bg-surface px-5 py-3 text-xs text-text-secondary">
          {remainingForFree === 0 ? (
            <span className="font-semibold text-success">
              You qualify for Free Pan-India Shipping!
            </span>
          ) : (
            <span>
              Add <strong className="text-text-primary">{formatINR(remainingForFree)}</strong> more for Free Shipping (above {formatINR(threshold)}).
            </span>
          )}
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-5">
          {cart.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <ShoppingBag className="mb-3 h-10 w-10 text-text-muted" />
              <p className="text-sm font-semibold text-text-primary">Your bag is empty</p>
              <p className="mt-1 text-xs text-text-secondary">
                Explore smartphones, audio, wearables, and accessories.
              </p>
              <Link
                to="/shop"
                onClick={() => setCartDrawerOpen(false)}
                className="mt-5 inline-flex min-h-[44px] items-center rounded-full bg-accent px-6 text-sm font-semibold text-white hover:bg-accent-hover"
              >
                Browse Shop
              </Link>
            </div>
          ) : (
            <ul className="space-y-4">
              {cart.map((item) => (
                <li
                  key={item.variantId}
                  className="flex gap-3.5 rounded-2xl border border-border bg-surface p-3.5"
                >
                  <img
                    src={item.image || "https://placehold.co/120x120/111823/7F8B9D?text=Tech"}
                    alt={item.productName}
                    className="h-20 w-20 shrink-0 rounded-xl border border-border bg-bg-elevated object-contain p-1.5"
                  />
                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          to={`/product/${item.slug}`}
                          onClick={() => setCartDrawerOpen(false)}
                          className="block truncate text-sm font-semibold text-text-primary hover:text-info"
                        >
                          {item.productName}
                        </Link>
                        <p className="text-xs text-text-muted">{item.variantName}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.variantId)}
                        aria-label={`Remove ${item.productName}`}
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-text-muted hover:bg-danger/15 hover:text-danger"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-2 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-full border border-border bg-bg-elevated">
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.variantId, item.quantity - 1)}
                          aria-label="Decrease quantity"
                          className="inline-flex h-9 w-9 items-center justify-center text-text-secondary hover:text-text-primary"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-7 text-center text-xs font-semibold text-text-primary">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.variantId, item.quantity + 1)}
                          aria-label="Increase quantity"
                          disabled={item.quantity >= item.stockQty}
                          className="inline-flex h-9 w-9 items-center justify-center text-text-secondary hover:text-text-primary disabled:opacity-40"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <span className="text-sm font-bold text-text-primary">
                        {formatINR(Number(item.price) * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {cart.length > 0 && (
          <div className="border-t border-border bg-surface p-5">
            <div className="mb-4 flex items-center justify-between text-sm">
              <span className="text-text-secondary">Subtotal (incl. GST)</span>
              <span className="font-display text-lg font-bold text-text-primary">
                {formatINR(cartSubtotal)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Link
                to="/cart"
                onClick={() => setCartDrawerOpen(false)}
                className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-border bg-bg-elevated px-4 text-sm font-semibold text-text-primary hover:border-border-strong"
              >
                View Bag
              </Link>
              <Link
                to="/checkout"
                onClick={() => setCartDrawerOpen(false)}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-accent px-4 text-sm font-semibold text-white hover:bg-accent-hover"
              >
                Checkout <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
