# PROJECT_CONTEXT.md — Mobiledesk

## Overview
- **Brand:** Mobiledesk
- **Type:** Single-brand B2C Electronics & Gadgets e-commerce store
- **Target Market:** India (Pan-India intended coverage), English language, INR (₹)
- **Target Audience:** Young adults aged 18–35, premium/mid-range positioning
- **Operations:** Wholesaler/distributor sourcing, self-managed inventory and packing, third-party courier delivery

## Initial Scope Boundaries
### In Scope
- Single-brand B2C storefront (responsive, mobile-first, dark premium tech aesthetic)
- Guest checkout & registered customer accounts (Email/Password + Google OAuth)
- Product catalogue (50–200 initial products) with variants & SKUs
- Search with suggestions, filters, and sorting
- Wishlist, cart drawer, streamlined checkout
- Razorpay payments (UPI, cards, net banking, wallets) with server-side verification
- Live order status & courier tracking
- Ratings, reviews with customer photos
- Customer support (WhatsApp, email, contact form)
- Admin Dashboard & Staff Panel with RBAC (Super Admin, Admin, Manager, Order Manager, Support Staff) & activity logs
- Inventory management with low-stock alerts
- Promotions, coupons, and sale pricing
- GST-compliant PDF invoicing (CGST/SGST/IGST)
- Sales, orders, customers, and revenue analytics
- SEO & Google indexing (sitemap, robots, metadata, structured data)

### Out of Initial Scope (Do Not Build)
- Multi-vendor marketplace / seller accounts
- Cash on Delivery (COD)
- EMI
- International sales / shipping
- Mobile applications
- POS / warehouse management systems
- Loyalty/membership systems or accounting software integrations

## Undecided / Configurable Business Data
The following items are not yet finalized and must be configurable via Admin Settings with clear placeholder defaults:
- Tagline, domain name, social links (note: `logo-Mobile desk.jpeg` exists in root)
- Exact categories, subcategories, brands, warranty terms, IMEI/serial tracking
- Courier partner/aggregator, free-shipping threshold, standard/express rates, serviceable PIN codes
- Legal entity name, registered address, verified GSTIN, HSN codes, GST rates
- 7-day return eligibility conditions, verified-purchase review rules, guest wishlist persistence
- Razorpay merchant activation details

## Design Philosophy
- Inspired by the NOVATEK reference (`DESIGN.md`), adapted to Mobiledesk's original brand identity.
- Near-black/midnight-navy backgrounds (`#070B12`, `#0D131E`, `#111823`), electric-blue accents (`#2864F0`), crisp white/grey typography (Inter / Manrope), restrained radial blue glows.
- 44×44 px minimum touch targets, keyboard navigation, `prefers-reduced-motion` support, separate click targets for card navigation vs. quick-add, and truthful trust/policy copy (e.g., 7-day returns).
