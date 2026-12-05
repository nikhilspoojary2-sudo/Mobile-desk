# DEPLOYMENT.md — Mobiledesk

## Manual Supabase Setup Guide (Phase 1)
1. **Run `database_setup.sql`:**
   - Open your Supabase Project Dashboard → **SQL Editor** → **New query**.
   - Paste the entire contents of `database_setup.sql` and click **Run**.
   - Note: This script has **not** been executed automatically; it must be run manually in Supabase.
2. **Create First Super Admin User:**
   - Go to **Authentication → Users → Add User** in the Supabase Dashboard.
   - Create a user with email & password (auto-confirm enabled). The `on_auth_user_created` trigger will automatically create their `profiles` row.
   - Copy the new user's `id` (UUID) and run in SQL Editor:
     ```sql
     INSERT INTO public.staff_members (profile_id, role, department, is_active)
     VALUES ('<USER_UUID>', 'super_admin', 'Executive', TRUE);
     ```
3. **Verify Storage Buckets:**
   - Go to **Storage** and confirm `product-images`, `banners`, `brand-logos` (public) and `invoices` (private) exist.
4. **Configure Frontend `.env`:**
   - Copy `.env.example` to `.env` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (also supports `VITE_SUPABASE_ANON_KEY`).
   - Run `npm run dev` to launch the Admin Panel.
