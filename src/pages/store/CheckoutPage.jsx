import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Tag, ShieldCheck, CheckCircle2 } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useStore } from "../../context/StoreContext";
import { useAuth } from "../../context/AuthContext";
import { formatINR } from "../../lib/format";

export default function CheckoutPage() {
  const navigate = useNavigate();
  const {
    cart,
    cartSubtotal,
    shippingSettings,
    gstSettings,
    appliedCoupon,
    setAppliedCoupon,
    clearCart,
  } = useStore();
  const { user, profile } = useAuth();

  const [savedAddresses, setSavedAddresses] = useState([]);
  const [activeCoupons, setActiveCoupons] = useState([]);
  const [couponInput, setCouponInput] = useState(appliedCoupon?.code || "");
  const [couponError, setCouponError] = useState("");
  const [shippingMethod, setShippingMethod] = useState("standard");

  const [form, setForm] = useState({
    full_name: profile?.full_name || "",
    email: user?.email || "",
    phone: "",
    line1: "",
    line2: "",
    city: "",
    state: "Maharashtra",
    pincode: "",
  });

  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    supabase
      .from("coupons")
      .select("code, description, discount_type, discount_value, min_order_value")
      .eq("is_active", true)
      .then(({ data }) => setActiveCoupons(data ?? []));
  }, []);

  useEffect(() => {
    if (!user?.id) return;
    setForm((prev) => ({
      ...prev,
      full_name: prev.full_name || profile?.full_name || "",
      email: prev.email || user.email || "",
    }));

    supabase
      .from("customers")
      .select("id, customer_addresses(*)")
      .eq("profile_id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.customer_addresses?.length) {
          setSavedAddresses(data.customer_addresses);
          const def = data.customer_addresses.find((a) => a.is_default) || data.customer_addresses[0];
          if (def) {
            setForm((prev) => ({
              ...prev,
              full_name: def.full_name,
              phone: def.phone,
              line1: def.line1,
              line2: def.line2 || "",
              city: def.city,
              state: def.state,
              pincode: def.pincode,
            }));
          }
        }
      });
  }, [user?.id, profile?.full_name, user?.email]);

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-text-primary">Your bag is empty</h1>
        <Link
          to="/shop"
          className="mt-5 inline-flex min-h-[44px] items-center rounded-full bg-accent px-6 text-sm font-semibold text-white"
        >
          Return to Shop
        </Link>
      </div>
    );
  }

  const applyCouponCode = async (codeStr) => {
    setCouponError("");
    const code = codeStr.trim().toUpperCase();
    if (!code) return;
    const { data, error: err } = await supabase
      .from("coupons")
      .select("*")
      .eq("code", code)
      .eq("is_active", true)
      .maybeSingle();

    if (err || !data) {
      setCouponError("Invalid or inactive coupon code.");
      return;
    }
    if (cartSubtotal < Number(data.min_order_value || 0)) {
      setCouponError(`Minimum order of ${formatINR(data.min_order_value)} required.`);
      return;
    }
    setAppliedCoupon(data);
    setCouponInput(data.code);
  };

  // Preview estimates (authoritative calculation happens in place_customer_order RPC)
  let previewDiscount = 0;
  if (appliedCoupon) {
    previewDiscount =
      appliedCoupon.discount_type === "percentage"
        ? (cartSubtotal * Number(appliedCoupon.discount_value)) / 100
        : Number(appliedCoupon.discount_value);
    if (appliedCoupon.max_discount_amount) {
      previewDiscount = Math.min(previewDiscount, Number(appliedCoupon.max_discount_amount));
    }
    previewDiscount = Math.min(previewDiscount, cartSubtotal);
  }

  const threshold = Number(shippingSettings?.free_shipping_threshold ?? 999);
  const stdRate = Number(shippingSettings?.standard_rate ?? 79);
  const expRate = Number(shippingSettings?.express_rate ?? 149);
  const previewShipping =
    shippingMethod === "express" ? expRate : cartSubtotal >= threshold ? 0 : stdRate;
  const previewTotal = Math.max(0, cartSubtotal - previewDiscount + previewShipping);
  const isIntraState =
    form.state.trim().toLowerCase() === (gstSettings?.state_name || "Maharashtra").toLowerCase();

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setError("");
    setPlacing(true);
    try {
      const { data, error: rpcErr } = await supabase.rpc("place_customer_order", {
        p_customer_email: form.email.trim().toLowerCase(),
        p_customer_name: form.full_name.trim(),
        p_customer_phone: form.phone.trim(),
        p_shipping_address: {
          full_name: form.full_name.trim(),
          phone: form.phone.trim(),
          line1: form.line1.trim(),
          line2: form.line2.trim(),
          city: form.city.trim(),
          state: form.state.trim(),
          pincode: form.pincode.trim(),
        },
        p_items: cart.map((i) => ({ variant_id: i.variantId, quantity: i.quantity })),
        p_coupon_code: appliedCoupon?.code || null,
        p_shipping_method: shippingMethod,
      });

      if (rpcErr) throw rpcErr;

      clearCart();
      navigate(`/order-confirmation/${encodeURIComponent(data.order_number)}`, {
        state: { orderSummary: data, email: form.email.trim().toLowerCase() },
      });
    } catch (err) {
      setError(err.message || "Unable to place order. Please verify stock and details.");
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-10 sm:px-6 lg:px-10">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-info">
          {user ? "Registered Checkout" : "Guest Checkout"}
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold text-text-primary">
          Streamlined Checkout
        </h1>
      </div>

      {error && (
        <div role="alert" className="mb-6 rounded-2xl border border-danger/40 bg-danger/10 p-4 text-sm text-danger">
          {error}
        </div>
      )}

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Shipping & Delivery */}
        <div className="space-y-6 lg:col-span-7">
          {savedAddresses.length > 0 && (
            <div className="rounded-2xl border border-border bg-surface p-5">
              <h2 className="mb-3 text-sm font-bold text-text-primary">Use Saved Address</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {savedAddresses.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        full_name: a.full_name,
                        phone: a.phone,
                        line1: a.line1,
                        line2: a.line2 || "",
                        city: a.city,
                        state: a.state,
                        pincode: a.pincode,
                      }))
                    }
                    className="rounded-xl border border-border bg-bg-elevated p-3 text-left text-xs hover:border-accent"
                  >
                    <p className="font-semibold text-text-primary">{a.full_name}</p>
                    <p className="text-text-secondary">{a.line1}, {a.city}</p>
                    <p className="text-text-muted">{a.state} — {a.pincode}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-border bg-surface p-6">
            <h2 className="mb-4 font-display text-lg font-bold text-text-primary">
              Contact &amp; Delivery Address
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <input required placeholder="Full Name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="min-h-[44px] rounded-xl border border-border bg-bg-elevated px-3.5 text-sm text-text-primary sm:col-span-2" />
              <input required type="email" placeholder="Email Address" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="min-h-[44px] rounded-xl border border-border bg-bg-elevated px-3.5 text-sm text-text-primary" />
              <input required placeholder="Mobile Number (+91...)" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="min-h-[44px] rounded-xl border border-border bg-bg-elevated px-3.5 text-sm text-text-primary" />
              <input required placeholder="Address Line 1 (House, Street)" value={form.line1} onChange={(e) => setForm({ ...form, line1: e.target.value })} className="min-h-[44px] rounded-xl border border-border bg-bg-elevated px-3.5 text-sm text-text-primary sm:col-span-2" />
              <input placeholder="Address Line 2 (Landmark, optional)" value={form.line2} onChange={(e) => setForm({ ...form, line2: e.target.value })} className="min-h-[44px] rounded-xl border border-border bg-bg-elevated px-3.5 text-sm text-text-primary sm:col-span-2" />
              <input required placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="min-h-[44px] rounded-xl border border-border bg-bg-elevated px-3.5 text-sm text-text-primary" />
              <input required placeholder="State (for CGST/SGST vs IGST)" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="min-h-[44px] rounded-xl border border-border bg-bg-elevated px-3.5 text-sm text-text-primary" />
              <input required pattern="[0-9]{6}" title="6-digit Indian PIN code" placeholder="PIN Code (6 digits)" value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} className="min-h-[44px] rounded-xl border border-border bg-bg-elevated px-3.5 text-sm text-text-primary" />
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-6">
            <h2 className="mb-4 font-display text-lg font-bold text-text-primary">Delivery Speed</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className={`flex cursor-pointer items-center justify-between rounded-xl border p-4 text-sm ${shippingMethod === "standard" ? "border-accent bg-accent-soft/40" : "border-border bg-bg-elevated"}`}>
                <div>
                  <input type="radio" name="ship" value="standard" checked={shippingMethod === "standard"} onChange={() => setShippingMethod("standard")} className="mr-2" />
                  <span className="font-semibold">Standard Delivery</span>
                  <p className="ml-5 text-xs text-text-muted">{shippingSettings?.estimated_delivery_days}</p>
                </div>
                <span className="font-bold">{cartSubtotal >= threshold ? "FREE" : formatINR(stdRate)}</span>
              </label>

              <label className={`flex cursor-pointer items-center justify-between rounded-xl border p-4 text-sm ${shippingMethod === "express" ? "border-accent bg-accent-soft/40" : "border-border bg-bg-elevated"}`}>
                <div>
                  <input type="radio" name="ship" value="express" checked={shippingMethod === "express"} onChange={() => setShippingMethod("express")} className="mr-2" />
                  <span className="font-semibold">Express Delivery</span>
                  <p className="ml-5 text-xs text-text-muted">Priority dispatch</p>
                </div>
                <span className="font-bold">{formatINR(expRate)}</span>
              </label>
            </div>
          </div>
        </div>

        {/* Right: Coupon & Order Summary */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-2xl border border-border bg-surface p-6">
            <h2 className="mb-3 flex items-center gap-2 font-display text-base font-bold text-text-primary">
              <Tag className="h-4 w-4 text-accent" /> Coupons &amp; Offers
            </h2>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Enter coupon code"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                className="min-h-[44px] flex-1 rounded-xl border border-border bg-bg-elevated px-3.5 text-sm uppercase text-text-primary"
              />
              <button
                type="button"
                onClick={() => applyCouponCode(couponInput)}
                className="min-h-[44px] rounded-full border border-border bg-bg-elevated px-5 text-xs font-semibold text-text-primary hover:border-accent"
              >
                Apply
              </button>
            </div>
            {couponError && <p className="mt-2 text-xs text-danger">{couponError}</p>}
            {appliedCoupon && (
              <div className="mt-2 flex items-center justify-between rounded-xl bg-success/10 px-3 py-2 text-xs text-success">
                <span className="flex items-center gap-1.5 font-semibold">
                  <CheckCircle2 className="h-3.5 w-3.5" /> {appliedCoupon.code} applied
                </span>
                <button type="button" onClick={() => { setAppliedCoupon(null); setCouponInput(""); }} className="underline">
                  Remove
                </button>
              </div>
            )}

            {activeCoupons.length > 0 && (
              <div className="mt-3 space-y-1.5">
                <p className="text-[11px] font-semibold uppercase text-text-muted">Available Offers:</p>
                {activeCoupons.map((c) => (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => applyCouponCode(c.code)}
                    className="block w-full rounded-xl border border-border bg-bg-elevated px-3 py-2 text-left text-xs hover:border-accent"
                  >
                    <span className="font-mono font-bold text-info">{c.code}</span> —{" "}
                    <span className="text-text-secondary">{c.description}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-border bg-surface p-6">
            <h2 className="mb-4 font-display text-lg font-bold text-text-primary">Order Summary</h2>
            <ul className="mb-4 divide-y divide-border text-sm">
              {cart.map((i) => (
                <li key={i.variantId} className="flex justify-between py-2.5">
                  <span className="text-text-secondary">
                    {i.productName} ({i.variantName}) × {i.quantity}
                  </span>
                  <span className="font-semibold text-text-primary">{formatINR(i.price * i.quantity)}</span>
                </li>
              ))}
            </ul>

            <div className="space-y-2 border-t border-border pt-4 text-sm">
              <div className="flex justify-between text-text-secondary">
                <span>Subtotal (incl. GST)</span>
                <span>{formatINR(cartSubtotal)}</span>
              </div>
              {previewDiscount > 0 && (
                <div className="flex justify-between text-success">
                  <span>Coupon Discount</span>
                  <span>-{formatINR(previewDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-text-secondary">
                <span>Shipping</span>
                <span>{previewShipping === 0 ? "FREE" : formatINR(previewShipping)}</span>
              </div>
              <div className="flex justify-between text-xs text-text-muted">
                <span>GST Mode ({isIntraState ? "Intra-state CGST + SGST" : "Inter-state IGST"})</span>
                <span>Computed server-side</span>
              </div>
              <div className="flex justify-between border-t border-border pt-3 font-display text-xl font-bold text-text-primary">
                <span>Payable Total</span>
                <span>{formatINR(previewTotal)}</span>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-border bg-bg-elevated p-3 text-xs text-text-secondary">
              <ShieldCheck className="mb-1 inline h-4 w-4 text-accent" /> Online payment via Razorpay (UPI, Cards, Net Banking, Wallets) will be completed in Phase 3. Order is placed in <strong className="text-text-primary">Pending Payment</strong> state with server-verified pricing &amp; stock reservation.
            </div>

            <button
              type="submit"
              disabled={placing}
              className="mt-5 min-h-[48px] w-full rounded-full bg-accent px-6 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
            >
              {placing ? "Validating & Placing Order..." : `Place Order (${formatINR(previewTotal)})`}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
