import { Link } from "react-router-dom";
import { useStore } from "../../context/StoreContext";

export default function StoreFooter() {
  const { websiteSettings } = useStore();

  return (
    <footer className="border-t border-border bg-bg-elevated">
      <div className="mx-auto max-w-[1360px] px-4 py-12 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-2.5 font-display text-lg font-bold text-text-primary">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-sm font-bold text-white">
                M
              </span>
              <span>{websiteSettings?.store_name || "Mobiledesk"}</span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-text-secondary">
              {websiteSettings?.tagline || "Precision Tech, Built for Everyday India."}
            </p>
            <p className="mt-3 text-xs text-text-muted">
              Pan-India Delivery · GST-Compliant Invoicing · INR (₹)
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-text-primary">
              Shop
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-text-secondary">
              <li><Link to="/shop" className="hover:text-text-primary">All Products</Link></li>
              <li><Link to="/categories" className="hover:text-text-primary">Categories</Link></li>
              <li><Link to="/shop?sort=newest" className="hover:text-text-primary">New Arrivals</Link></li>
              <li><Link to="/shop?deals=true" className="hover:text-text-primary">Special Deals</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-text-primary">
              Customer Support
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-text-secondary">
              <li><Link to="/track" className="hover:text-text-primary">Track Your Order</Link></li>
              <li><Link to="/support" className="hover:text-text-primary">Contact &amp; WhatsApp Help</Link></li>
              <li><Link to="/account" className="hover:text-text-primary">My Account &amp; Orders</Link></li>
              <li><Link to="/wishlist" className="hover:text-text-primary">Saved Wishlist</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-text-primary">
              Policies &amp; Payments
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-text-secondary">
              <li>
                {websiteSettings?.return_window_days || 7}-Day Returns Policy
              </li>
              <li>Email: {websiteSettings?.support_email || "support@mobiledesk.example"}</li>
              <li>WhatsApp: {websiteSettings?.whatsapp_number || "+91-9000000000"}</li>
              <li className="text-xs text-text-muted">
                Accepted: UPI, Cards, Net Banking &amp; Wallets
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-border pt-6 text-xs text-text-muted sm:flex-row">
          <p>© {new Date().getFullYear()} {websiteSettings?.store_name || "Mobiledesk"}. All rights reserved.</p>
          <p>India · English · INR (₹)</p>
        </div>
      </div>
    </footer>
  );
}
