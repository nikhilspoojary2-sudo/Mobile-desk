# DATABASE_SCHEMA.md — Mobiledesk

## Phase 1 Base Schema (`database_setup.sql`)
12 numbered sections: extensions/enums, auth/roles/staff/audit logs, catalog/dealers/variants/images, stock movements + triggers, GST/coupons, orders/invoices/customers with point-in-time snapshots, banners/settings/notifications, triggers/functions, indexes/constraints, RLS policies, storage buckets, and placeholder seed data.

## Phase 2 Additions (Customer Website — Manual SQL Execution Required)
1. **New Tables:**
   - `public.reviews` (`id`, `product_id`, `user_id`, `reviewer_name`, `rating`, `title`, `comment`, `photos TEXT[]`, `is_verified_purchase`, `is_approved`, `created_at`)
   - `public.wishlists` (`id`, `user_id`, `product_id`, `created_at`, unique `(user_id, product_id)`)
2. **New Storage Bucket:**
   - `review-photos` (public read, authenticated upload)
3. **Public & Customer RLS Policies:**
   - Public `SELECT` on active `brands`, `categories`, `products`, `product_variants`, `product_images`, `banners`, `coupons`, `website_settings`, `shipping_settings`, `gst_settings` (safe public fields).
   - Customer owner `SELECT`/`INSERT`/`UPDATE`/`DELETE` on `wishlists`, `reviews`, `customers` (`profile_id = auth.uid()`), `customer_addresses`, and `orders`/`order_items`/`order_status_history` for own customer record.
4. **Server-Side RPCs (`SECURITY DEFINER`):**
   - `place_customer_order(p_customer_email, p_customer_name, p_customer_phone, p_shipping_address, p_items, p_coupon_code, p_shipping_method)` — validates live `stock_qty`, computes authoritative prices/discounts/shipping/GST (CGST+SGST vs IGST), inserts `orders` + `order_items` snapshots + `order_status_history` + `notifications`, and deducts stock via `stock_movements`.
   - `track_order_by_number(p_order_number, p_email)` — returns safe order & status history for guest or registered order tracking.

## Phase 3 Additions (Staff Panel & RBAC — `phase3_staff_migration.sql`)
1. **Profile & Staff Enhancements:**
   - `public.profiles.account_type` (`'customer' | 'staff'`, default `'customer'`, backfilled for existing `staff_members`).
   - `public.staff_members.status` (`'active' | 'inactive' | 'suspended'`, synced with `is_active` via `sync_staff_status()` trigger) and `job_title`.
   - `protect_profile_security_fields()` trigger prevents non-admins from modifying `account_type` or `is_active`.
2. **New Tables:**
   - `public.user_permissions` (`id`, `staff_member_id`, `permission_id`, `granted`, `granted_by`, `reason`, `created_at`, `updated_at`, unique `(staff_member_id, permission_id)`) — per-staff permission overrides (grant/revoke beyond role defaults).
   - `public.staff_tasks` (`id`, `title`, `description`, `assigned_to`, `assigned_by`, `priority`, `status`, `due_date`, `related_entity_type`, `related_entity_id`, `completed_at`, `created_at`, `updated_at`).
   - `public.support_tickets` (`id`, `ticket_number`, `customer_id`, `order_id`, `customer_name`, `customer_email`, `customer_phone`, `subject`, `message`, `category`, `priority`, `status`, `assigned_to`, `resolution_notes`, `resolved_by`, `resolved_at`, `created_at`, `updated_at`).
   - `public.support_ticket_replies` (`id`, `ticket_id`, `sender_id`, `sender_name`, `sender_role`, `message`, `is_internal_note`, `created_at`).
   - `public.notifications` extended with `target_staff_id` and `target_role`.
3. **Granular Permissions & DB-Level RLS:**
   - Seeded 19 granular permission codes (`orders.*`, `inventory.*`, `products.*`, `customers.view_sensitive`, `support.*`, `tasks.*`, `activity.*`, `notifications.*`) and default `role_permissions` for all 5 roles.
   - Replaced broad `Staff full access` policies with `has_permission(code)` RLS policies per table/operation, plus `protect_product_pricing()` trigger blocking unauthorized price/MRP edits.
4. **Server-Side RPCs (`SECURITY DEFINER`):**
   - `has_permission(p_code TEXT)` & `get_my_permissions()` — evaluates `super_admin` + `user_permissions` overrides + `role_permissions`.
   - `staff_update_order_status(...)` — permission-gated order status & shipment update with automatic `order_status_history` & `activity_logs`.
   - `get_staff_performance_summary(p_days INTEGER)` — 30-day per-staff metrics for Admins/Managers.
