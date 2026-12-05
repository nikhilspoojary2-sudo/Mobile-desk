import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "./AuthContext";

const StoreContext = createContext(null);

const CART_STORAGE_KEY = "mobiledesk_cart_v1";
const WISHLIST_STORAGE_KEY = "mobiledesk_wishlist_v1";

export function StoreProvider({ children }) {
  const { user } = useAuth();
  const [websiteSettings, setWebsiteSettings] = useState({
    store_name: "Mobiledesk",
    tagline: "Precision Tech, Built for Everyday India",
    support_email: "support@mobiledesk.example",
    whatsapp_number: "+91-9000000000",
    return_window_days: 7,
    return_policy_summary: "7-day return policy subject to product condition & eligibility.",
    social_links: {},
  });
  const [shippingSettings, setShippingSettings] = useState({
    free_shipping_threshold: 999,
    standard_rate: 79,
    express_rate: 149,
    estimated_delivery_days: "3-6 business days",
  });
  const [gstSettings, setGstSettings] = useState({
    state_name: "Maharashtra",
    default_gst_rate: 18,
  });

  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [wishlist, setWishlist] = useState(() => {
    try {
      const saved = localStorage.getItem(WISHLIST_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState(null);

  // Load public store settings
  useEffect(() => {
    async function loadSettings() {
      const [{ data: w }, { data: s }, { data: g }] = await Promise.all([
        supabase.from("website_settings").select("*").limit(1).maybeSingle(),
        supabase.from("shipping_settings").select("*").limit(1).maybeSingle(),
        supabase.from("gst_settings").select("state_name, default_gst_rate").limit(1).maybeSingle(),
      ]);
      if (w) setWebsiteSettings(w);
      if (s) setShippingSettings(s);
      if (g) setGstSettings(g);
    }
    loadSettings();
  }, []);

  // Persist guest cart & wishlist in localStorage
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
    } catch {
      // ignore storage errors
    }
  }, [wishlist]);

  // Sync wishlist with Supabase for logged-in users
  useEffect(() => {
    if (!user?.id) return;
    supabase
      .from("wishlists")
      .select("product_id")
      .eq("user_id", user.id)
      .then(({ data }) => {
        if (data && data.length > 0) {
          setWishlist((prev) => Array.from(new Set([...prev, ...data.map((r) => r.product_id)])));
        }
      });
  }, [user?.id]);

  const addToCart = useCallback((item, qty = 1) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.variantId === item.variantId);
      const maxStock = Number(item.stockQty ?? 99);
      if (existing) {
        const nextQty = Math.min(maxStock, existing.quantity + qty);
        return prev.map((i) =>
          i.variantId === item.variantId ? { ...i, quantity: nextQty, stockQty: maxStock } : i
        );
      }
      if (maxStock <= 0) return prev;
      return [...prev, { ...item, quantity: Math.min(maxStock, qty) }];
    });
    setCartDrawerOpen(true);
  }, []);

  const updateCartQuantity = useCallback((variantId, nextQty) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.variantId !== variantId) return item;
          const clamped = Math.min(Number(item.stockQty ?? 99), Math.max(0, nextQty));
          return { ...item, quantity: clamped };
        })
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeFromCart = useCallback((variantId) => {
    setCart((prev) => prev.filter((item) => item.variantId !== variantId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedCoupon(null);
  }, []);

  const toggleWishlist = useCallback(
    async (productId) => {
      const exists = wishlist.includes(productId);
      setWishlist((prev) =>
        exists ? prev.filter((id) => id !== productId) : [...prev, productId]
      );
      if (user?.id) {
        if (exists) {
          await supabase
            .from("wishlists")
            .delete()
            .eq("user_id", user.id)
            .eq("product_id", productId);
        } else {
          await supabase
            .from("wishlists")
            .upsert({ user_id: user.id, product_id: productId }, { onConflict: "user_id,product_id" });
        }
      }
    },
    [wishlist, user?.id]
  );

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);
  const cartSubtotal = cart.reduce((sum, i) => sum + Number(i.price) * i.quantity, 0);

  return (
    <StoreContext.Provider
      value={{
        websiteSettings,
        shippingSettings,
        gstSettings,
        cart,
        cartCount,
        cartSubtotal,
        cartDrawerOpen,
        setCartDrawerOpen,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        wishlist,
        toggleWishlist,
        appliedCoupon,
        setAppliedCoupon,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
