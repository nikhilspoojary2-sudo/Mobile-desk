# CURRENT_STATE.md — Mobiledesk

**Last Updated:** 2026-12-07
**Current Phase:** Phase 9 (Razorpay, GST Invoicing & Production Config) Complete — Awaiting Manual SQL & Edge Function Deployment

## Status Summary
- **Customer Website** (`/`): Includes Razorpay Checkout (`CheckoutPage.jsx` with retry & optional COD), verified `OrderConfirmationPage.jsx`, and printable/downloadable `GstInvoiceModal.jsx`.
- **Admin Panel** (`/admin/*`): Includes `PaymentsPage.jsx` (`/admin/payments` for transactions, refunds, webhook logs) and expanded `SettingsPage.jsx` (invoice prefix/sequence/footer, Razorpay Key ID/mode, COD toggle, SMTP/sender settings).
- **Staff Panel** (`/staff/*`): Preserved with granular DB-level RBAC.
- **Supabase Edge Functions** (`supabase/functions/`): `create-razorpay-order`, `verify-razorpay-payment`, `razorpay-webhook`, `process-razorpay-refund`.
- **`VITE_APP_URL`** standardized in `src/lib/config.js` and `AuthContext.jsx`.

## Pending Manual Steps
1. Run [`phase9_payments_gst_migration.sql`](file:///c:/Users/HP/E-Commerce/phase9_payments_gst_migration.sql) in the Supabase SQL Editor.
2. Deploy the 4 Edge Functions and set Supabase Secrets (`APP_URL`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, optional `RESEND_API_KEY`).
3. Configure Supabase Auth Site URL / Redirect URLs and Razorpay Webhook URL per [`.ai/DEPLOYMENT.md`](file:///c:/Users/HP/E-Commerce/.ai/DEPLOYMENT.md).
