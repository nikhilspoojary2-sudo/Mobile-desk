import { Link } from "react-router-dom";
import { Trash2, Plus, Minus, ArrowRight, ShoppingBag } from "lucide-react";
import { useStore } from "../../context/StoreContext";
import { formatINR } from "../../lib/format";

export default function CartPage() {
  const { cart, cartSubtotal, updateCartQuantity, removeFromCart, shippingSettings } = useStore();
  const threshold = Number(shippingSettings?.free_shipping_threshold ?? 999);
  const stdRate = Number(shippingSettings?.standard_rate ?? 79);
  const shipping = cartSubtotal >= threshold || cart.length === 0 ? 0 : stdRate;

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-10 sm:px-6 lg:px-10">
      <h1 className="mb-6 font-display text-3xl font-bold text-text-primary">Shopping Bag</h1>

      {cart.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-bg-elevated p-12 text-center">
          <ShoppingBag className="mx-auto mb-3 h-10 w-10 text-text-muted" />
          <p className="text-base font-semibold text-text-primary">Your bag is empty</p>
          <Link
            to="/shop"
            className="mt-5 inline-flex min-h-[44px] items-center rounded-full bg-accent px-6 text-sm font-semibold text-white"
          >
            Continue Shopping
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            {cart.map((item) => (
              <div
                key={item.variantId}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-4"
              >
                <div className="flex items-center gap-4">
                  <img
                    src={item.image || "https://placehold.co/120x120/111823/7F8B9D?text=Tech"}
                    alt={item.productName}
                    className="h-20 w-20 rounded-xl border border-border bg-bg-elevated object-contain p-1.5"
                  />
                  <div>
                    <Link to={`/product/${item.slug}`} className="font-semibold text-text-primary hover:text-info">
                      {item.productName}
                    </Link>
                    <p className="text-xs text-text-muted">{item.variantName} · SKU: {item.sku}</p>
                    <p className="mt-1 text-sm font-bold text-text-primary">{formatINR(item.price)}</p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="inline-flex items-center rounded-full border border-border bg-bg-elevated">
                    <button
                      type="button"
                      onClick={() => updateCartQuantity(item.variantId, item.quantity - 1)}
                      aria-label="Decrease quantity"
                      className="inline-flex h-10 w-10 items-center justify-center"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-8 text-center text-sm font-semibold">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateCartQuantity(item.variantId, item.quantity + 1)}
                      aria-label="Increase quantity"
                      disabled={item.quantity >= item.stockQty}
                      className="inline-flex h-10 w-10 items-center justify-center disabled:opacity-40"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeFromCart(item.variantId)}
                    aria-label="Remove item"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full text-danger hover:bg-danger/15"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-4">
            <div className="rounded-2xl border border-border bg-surface p-6">
              <h2 className="font-display text-lg font-bold text-text-primary">Order Summary</h2>
              <div className="mt-4 space-y-2.5 text-sm">
                <div className="flex justify-between text-text-secondary">
                  <span>Subtotal (incl. GST)</span>
                  <span className="font-semibold text-text-primary">{formatINR(cartSubtotal)}</span>
                </div>
                <div className="flex justify-between text-text-secondary">
                  <span>Estimated Shipping</span>
                  <span className="font-semibold text-text-primary">
                    {shipping === 0 ? "FREE" : formatINR(shipping)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-border pt-3 text-base font-bold text-text-primary">
                  <span>Estimated Total</span>
                  <span>{formatINR(cartSubtotal + shipping)}</span>
                </div>
              </div>
              <Link
                to="/checkout"
                className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-accent px-6 text-sm font-semibold text-white hover:bg-accent-hover"
              >
                Proceed to Checkout <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
