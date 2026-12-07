/**
 * Canonical public URL for Mobiledesk (set VITE_APP_URL in .env / hosting provider).
 * Falls back to window.location.origin when running locally without VITE_APP_URL.
 */
export function getAppUrl() {
  const configured = import.meta.env.VITE_APP_URL;
  if (configured && typeof configured === "string" && configured.trim()) {
    return configured.trim().replace(/\/+$/, "");
  }
  if (typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin;
  }
  return "";
}

export function getTrackingUrl(orderNumber, email = "") {
  const base = getAppUrl();
  const params = new URLSearchParams();
  if (orderNumber) params.set("order", orderNumber);
  if (email) params.set("email", email);
  return `${base}/track?${params.toString()}`;
}

export function getRazorpayPublicKey(websiteSettingsKey) {
  return (
    websiteSettingsKey?.trim() ||
    import.meta.env.VITE_RAZORPAY_KEY_ID?.trim() ||
    ""
  );
}
