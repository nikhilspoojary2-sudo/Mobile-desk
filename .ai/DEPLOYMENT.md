# DEPLOYMENT.md — Mobiledesk

## 1. SQL Migrations (Supabase SQL Editor — Run in Order)
1. `database_setup.sql` (Core schema, roles, catalog, inventory, orders, seed data)
2. `phase2_storefront_migration.sql` (Storefront RLS, `reviews`, `wishlists`, `place_customer_order` & `track_order_by_number` RPCs)
3. `phase3_staff_migration.sql` (Staff RBAC, `user_permissions`, `staff_tasks`, `support_tickets`, granular RLS & triggers)
4. `phase9_payments_gst_migration.sql` (Razorpay `payments`, `refunds`, `webhook_event_logs`, `generate_gst_invoice`, `is_gst_inclusive`, shipping GST)

---

## 2. Frontend Environment Variables (`.env` / Vercel)
Set these in **Vercel → Project Settings → Environment Variables** and `.env`:
- `VITE_APP_URL` = `https://mobile-desk.vercel.app` *(no trailing slash)*
- `VITE_SUPABASE_URL` = `https://jodiwshnlehblqflbpkp.supabase.co`
- `VITE_SUPABASE_PUBLISHABLE_KEY` = your Supabase publishable/anon key
- `VITE_RAZORPAY_KEY_ID` = your Razorpay public Key ID (`rzp_test_...` or `rzp_live_...`)

> **NEVER** expose `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `RESEND_API_KEY`, or `SUPABASE_SERVICE_ROLE_KEY` in any `VITE_*` variable.

---

## 3. Supabase Edge Functions & Secrets
Deploy all 4 Edge Functions:
```bash
supabase functions deploy create-razorpay-order
supabase functions deploy verify-razorpay-payment
supabase functions deploy razorpay-webhook --no-verify-jwt
supabase functions deploy process-razorpay-refund
```

Set Edge Function Secrets in **Supabase Dashboard → Edge Functions → Secrets** (or `supabase secrets set`):
- `APP_URL` = `https://mobile-desk.vercel.app`
- `RAZORPAY_KEY_ID` = `rzp_test_...` / `rzp_live_...`
- `RAZORPAY_KEY_SECRET` = your Razorpay Key Secret
- `RAZORPAY_WEBHOOK_SECRET` = your Razorpay Webhook Secret
- `RESEND_API_KEY` = *(optional)* Resend API key for order confirmation emails
- `SENDER_EMAIL` = *(optional)* verified sender address (e.g., `orders@yourdomain.com`)

---

## 4. Supabase Auth Configuration (Production Domain)
In **Supabase Dashboard → Authentication → URL Configuration**:
1. **Site URL:** `https://mobile-desk.vercel.app`
2. **Redirect URLs:** Add:
   - `https://mobile-desk.vercel.app/**`
   - `https://mobile-desk.vercel.app/auth`
   - `https://mobile-desk.vercel.app/account`
   - `http://localhost:5173/**` *(for local development)*

---

## 5. Razorpay Dashboard Webhook Configuration
In **Razorpay Dashboard → Account & Settings → Webhooks → Add New Webhook**:
1. **Webhook URL:** `https://jodiwshnlehblqflbpkp.supabase.co/functions/v1/razorpay-webhook`
2. **Secret:** Set a strong secret and save the exact same value as `RAZORPAY_WEBHOOK_SECRET` in Supabase Edge Function Secrets.
3. **Active Events to Subscribe:**
   - `payment.captured`
   - `payment.failed`
   - `order.paid`
   - `refund.created`
   - `refund.processed`
