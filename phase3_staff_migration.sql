-- ============================================================================
-- MOBILEDESK — PHASE 3: STAFF PANEL & MANAGEMENT SYSTEM MIGRATION
-- Execute this script in the Supabase SQL Editor (after database_setup.sql).
-- ============================================================================

-- ============================================================================
-- 1. PROFILE & STAFF_MEMBERS ENHANCEMENTS
-- ============================================================================
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS account_type TEXT NOT NULL DEFAULT 'customer'
  CHECK (account_type IN ('customer', 'staff'));

ALTER TABLE public.staff_members
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active'
  CHECK (status IN ('active', 'inactive', 'suspended'));

ALTER TABLE public.staff_members
  ADD COLUMN IF NOT EXISTS job_title TEXT;

-- Backfill existing staff profiles to account_type = 'staff'
UPDATE public.profiles p
SET account_type = 'staff'
FROM public.staff_members sm
WHERE sm.profile_id = p.id;

-- Keep staff_members.is_active and staff_members.status synchronized
UPDATE public.staff_members
SET status = CASE WHEN is_active THEN 'active' ELSE 'inactive' END;

CREATE OR REPLACE FUNCTION public.sync_staff_status()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status IS NULL THEN
      NEW.status := CASE WHEN NEW.is_active THEN 'active' ELSE 'inactive' END;
    ELSE
      NEW.is_active := (NEW.status = 'active');
    END IF;
    UPDATE public.profiles SET account_type = 'staff' WHERE id = NEW.profile_id;
  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.status IS DISTINCT FROM OLD.status THEN
      NEW.is_active := (NEW.status = 'active');
    ELSIF NEW.is_active IS DISTINCT FROM OLD.is_active THEN
      NEW.status := CASE WHEN NEW.is_active THEN 'active' ELSE 'inactive' END;
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_sync_staff_status ON public.staff_members;
CREATE TRIGGER trg_sync_staff_status
  BEFORE INSERT OR UPDATE ON public.staff_members
  FOR EACH ROW EXECUTE FUNCTION public.sync_staff_status();

-- Prevent non-admins from escalating their own profile account_type or active state
CREATE OR REPLACE FUNCTION public.protect_profile_security_fields()
RETURNS TRIGGER AS $$
BEGIN
  IF (NEW.account_type IS DISTINCT FROM OLD.account_type OR NEW.is_active IS DISTINCT FROM OLD.is_active) THEN
    IF auth.uid() IS NOT NULL AND NOT public.has_role(ARRAY['super_admin', 'admin']::staff_role_enum[]) THEN
      RAISE EXCEPTION 'Only administrators can modify account_type or active status.'
        USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_protect_profile_security ON public.profiles;
CREATE TRIGGER trg_protect_profile_security
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_security_fields();

-- ============================================================================
-- 2. GRANULAR PERMISSIONS & INDIVIDUAL USER OVERRIDES
-- ============================================================================
INSERT INTO public.permissions (code, module, description) VALUES
  ('orders.view', 'orders', 'View orders and order items'),
  ('orders.update_status', 'orders', 'Update order fulfillment statuses'),
  ('orders.manage_shipment', 'orders', 'Assign courier partner and tracking details'),
  ('inventory.view', 'inventory', 'View stock levels and movement history'),
  ('inventory.adjust', 'inventory', 'Record stock receiving and adjustments'),
  ('products.view', 'products', 'View product catalog and variants'),
  ('products.edit', 'products', 'Edit product descriptions and details'),
  ('products.edit_pricing', 'products', 'Modify product prices and discounts'),
  ('products.delete', 'products', 'Delete products or variants'),
  ('customers.view_sensitive', 'customers', 'View unmasked customer phone/email/address'),
  ('support.view', 'support', 'View customer support tickets and enquiries'),
  ('support.reply', 'support', 'Reply to customer support tickets'),
  ('support.resolve', 'support', 'Resolve or close support tickets and return requests'),
  ('tasks.view', 'tasks', 'View assigned staff tasks'),
  ('tasks.manage', 'tasks', 'Create, assign, and manage all staff tasks'),
  ('activity.view_own', 'activity', 'View own activity log history'),
  ('activity.view_all', 'activity', 'View all staff activity logs and performance'),
  ('notifications.view', 'notifications', 'View staff notifications'),
  ('notifications.manage', 'notifications', 'Mark or manage notifications')
ON CONFLICT (code) DO NOTHING;

-- Individual per-staff permission overrides (grant or revoke beyond role defaults)
CREATE TABLE IF NOT EXISTS public.user_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_member_id UUID NOT NULL REFERENCES public.staff_members(id) ON DELETE CASCADE,
  permission_id UUID NOT NULL REFERENCES public.permissions(id) ON DELETE CASCADE,
  granted BOOLEAN NOT NULL DEFAULT TRUE,
  granted_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (staff_member_id, permission_id)
);

DROP TRIGGER IF EXISTS trg_user_permissions_updated_at ON public.user_permissions;
CREATE TRIGGER trg_user_permissions_updated_at
  BEFORE UPDATE ON public.user_permissions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Seed sensible default role_permissions for all 5 roles
DO $$
DECLARE
  v_role_id UUID;
  v_perm_codes TEXT[];
  v_code TEXT;
BEGIN
  -- super_admin gets everything
  SELECT id INTO v_role_id FROM public.roles WHERE slug = 'super_admin';
  IF v_role_id IS NOT NULL THEN
    INSERT INTO public.role_permissions (role_id, permission_id)
    SELECT v_role_id, p.id FROM public.permissions p
    ON CONFLICT DO NOTHING;
  END IF;

  -- admin
  SELECT id INTO v_role_id FROM public.roles WHERE slug = 'admin';
  v_perm_codes := ARRAY[
    'dashboard.view', 'catalog.manage', 'dealers.manage', 'inventory.manage',
    'orders.manage', 'customers.view', 'coupons.manage', 'staff.manage',
    'settings.manage', 'logs.view', 'orders.view', 'orders.update_status',
    'orders.manage_shipment', 'inventory.view', 'inventory.adjust',
    'products.view', 'products.edit', 'products.edit_pricing', 'products.delete',
    'customers.view_sensitive', 'support.view', 'support.reply', 'support.resolve',
    'tasks.view', 'tasks.manage', 'activity.view_own', 'activity.view_all',
    'notifications.view', 'notifications.manage'
  ];
  IF v_role_id IS NOT NULL THEN
    FOREACH v_code IN ARRAY v_perm_codes LOOP
      INSERT INTO public.role_permissions (role_id, permission_id)
      SELECT v_role_id, p.id FROM public.permissions p WHERE p.code = v_code
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  -- manager
  SELECT id INTO v_role_id FROM public.roles WHERE slug = 'manager';
  v_perm_codes := ARRAY[
    'dashboard.view', 'catalog.manage', 'dealers.manage', 'inventory.manage',
    'orders.manage', 'customers.view', 'coupons.manage', 'logs.view',
    'orders.view', 'orders.update_status', 'orders.manage_shipment',
    'inventory.view', 'inventory.adjust', 'products.view', 'products.edit',
    'products.edit_pricing', 'customers.view_sensitive', 'support.view',
    'support.reply', 'support.resolve', 'tasks.view', 'tasks.manage',
    'activity.view_own', 'activity.view_all', 'notifications.view', 'notifications.manage'
  ];
  IF v_role_id IS NOT NULL THEN
    FOREACH v_code IN ARRAY v_perm_codes LOOP
      INSERT INTO public.role_permissions (role_id, permission_id)
      SELECT v_role_id, p.id FROM public.permissions p WHERE p.code = v_code
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  -- order_manager
  SELECT id INTO v_role_id FROM public.roles WHERE slug = 'order_manager';
  v_perm_codes := ARRAY[
    'dashboard.view', 'orders.view', 'orders.update_status', 'orders.manage_shipment',
    'orders.manage', 'inventory.view', 'inventory.adjust', 'products.view',
    'customers.view', 'tasks.view', 'activity.view_own', 'notifications.view'
  ];
  IF v_role_id IS NOT NULL THEN
    FOREACH v_code IN ARRAY v_perm_codes LOOP
      INSERT INTO public.role_permissions (role_id, permission_id)
      SELECT v_role_id, p.id FROM public.permissions p WHERE p.code = v_code
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  -- support_staff
  SELECT id INTO v_role_id FROM public.roles WHERE slug = 'support_staff';
  v_perm_codes := ARRAY[
    'dashboard.view', 'orders.view', 'customers.view', 'products.view',
    'support.view', 'support.reply', 'support.resolve', 'tasks.view',
    'activity.view_own', 'notifications.view'
  ];
  IF v_role_id IS NOT NULL THEN
    FOREACH v_code IN ARRAY v_perm_codes LOOP
      INSERT INTO public.role_permissions (role_id, permission_id)
      SELECT v_role_id, p.id FROM public.permissions p WHERE p.code = v_code
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;
END $$;

-- ============================================================================
-- 3. EFFECTIVE PERMISSION EVALUATION FUNCTIONS (RLS + RPC)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.is_admin_or_staff()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM public.staff_members sm
    JOIN public.profiles p ON p.id = sm.profile_id
    WHERE sm.profile_id = auth.uid()
      AND sm.is_active = TRUE
      AND sm.status = 'active'
      AND p.is_active = TRUE
  );
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.has_permission(p_code TEXT)
RETURNS BOOLEAN AS $$
DECLARE
  v_staff_id UUID;
  v_role staff_role_enum;
  v_override BOOLEAN;
BEGIN
  SELECT sm.id, sm.role
  INTO v_staff_id, v_role
  FROM public.staff_members sm
  JOIN public.profiles p ON p.id = sm.profile_id
  WHERE sm.profile_id = auth.uid()
    AND sm.is_active = TRUE
    AND sm.status = 'active'
    AND p.is_active = TRUE;

  IF v_staff_id IS NULL THEN
    RETURN FALSE;
  END IF;

  IF v_role = 'super_admin' THEN
    RETURN TRUE;
  END IF;

  -- 1. Check individual override first
  SELECT up.granted
  INTO v_override
  FROM public.user_permissions up
  JOIN public.permissions perm ON perm.id = up.permission_id
  WHERE up.staff_member_id = v_staff_id
    AND perm.code = p_code;

  IF v_override IS NOT NULL THEN
    RETURN v_override;
  END IF;

  -- 2. Fallback to role_permissions
  RETURN EXISTS (
    SELECT 1
    FROM public.role_permissions rp
    JOIN public.roles r ON r.id = rp.role_id
    JOIN public.permissions perm ON perm.id = rp.permission_id
    WHERE r.slug = v_role
      AND perm.code = p_code
  );
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.get_my_permissions()
RETURNS TABLE(permission_code TEXT, source TEXT) AS $$
DECLARE
  v_staff_id UUID;
  v_role staff_role_enum;
BEGIN
  SELECT sm.id, sm.role
  INTO v_staff_id, v_role
  FROM public.staff_members sm
  JOIN public.profiles p ON p.id = sm.profile_id
  WHERE sm.profile_id = auth.uid()
    AND sm.is_active = TRUE
    AND sm.status = 'active'
    AND p.is_active = TRUE;

  IF v_staff_id IS NULL THEN
    RETURN;
  END IF;

  IF v_role = 'super_admin' THEN
    RETURN QUERY
    SELECT p.code, 'super_admin'::TEXT
    FROM public.permissions p
    ORDER BY p.code;
    RETURN;
  END IF;

  RETURN QUERY
  WITH role_perms AS (
    SELECT perm.id, perm.code
    FROM public.role_permissions rp
    JOIN public.roles r ON r.id = rp.role_id
    JOIN public.permissions perm ON perm.id = rp.permission_id
    WHERE r.slug = v_role
  ),
  overrides AS (
    SELECT perm.id, perm.code, up.granted
    FROM public.user_permissions up
    JOIN public.permissions perm ON perm.id = up.permission_id
    WHERE up.staff_member_id = v_staff_id
  )
  SELECT rp.code, 'role'::TEXT
  FROM role_perms rp
  WHERE NOT EXISTS (
    SELECT 1 FROM overrides o WHERE o.id = rp.id AND o.granted = FALSE
  )
  UNION
  SELECT o.code, 'override_grant'::TEXT
  FROM overrides o
  WHERE o.granted = TRUE
  ORDER BY 1;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- ============================================================================
-- 4. STAFF TASKS, SUPPORT TICKETS & TARGETED NOTIFICATIONS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.staff_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  assigned_to UUID REFERENCES public.staff_members(id) ON DELETE SET NULL,
  assigned_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'cancelled')),
  due_date TIMESTAMPTZ,
  related_entity_type TEXT,
  related_entity_id TEXT,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_staff_tasks_updated_at ON public.staff_tasks;
CREATE TRIGGER trg_staff_tasks_updated_at
  BEFORE UPDATE ON public.staff_tasks
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX IF NOT EXISTS idx_staff_tasks_assigned ON public.staff_tasks(assigned_to, status);

CREATE TABLE IF NOT EXISTS public.support_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_number TEXT UNIQUE NOT NULL,
  customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
  order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_phone TEXT,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'general' CHECK (category IN ('order', 'return', 'refund', 'product', 'payment', 'general')),
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'waiting_customer', 'resolved', 'closed')),
  assigned_to UUID REFERENCES public.staff_members(id) ON DELETE SET NULL,
  resolution_notes TEXT,
  resolved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_support_tickets_updated_at ON public.support_tickets;
CREATE TRIGGER trg_support_tickets_updated_at
  BEFORE UPDATE ON public.support_tickets
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX IF NOT EXISTS idx_support_tickets_status ON public.support_tickets(status, created_at DESC);

CREATE TABLE IF NOT EXISTS public.support_ticket_replies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id UUID NOT NULL REFERENCES public.support_tickets(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  sender_name TEXT NOT NULL,
  sender_role TEXT,
  message TEXT NOT NULL,
  is_internal_note BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Extend notifications for targeted staff alerts
ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS target_staff_id UUID REFERENCES public.staff_members(id) ON DELETE CASCADE;

ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS target_role staff_role_enum;

-- ============================================================================
-- 5. PRODUCT PRICE PROTECTION TRIGGER (PREVENT UNAUTHORIZED PRICE EDITS)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.protect_product_pricing()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_TABLE_NAME = 'products' THEN
    IF (NEW.selling_price IS DISTINCT FROM OLD.selling_price OR NEW.mrp IS DISTINCT FROM OLD.mrp OR NEW.discount_percent IS DISTINCT FROM OLD.discount_percent) THEN
      IF NOT (public.has_permission('catalog.manage') OR public.has_permission('products.edit_pricing')) THEN
        RAISE EXCEPTION 'Insufficient permission to modify product pricing.'
          USING ERRCODE = '42501';
      END IF;
    END IF;
  ELSIF TG_TABLE_NAME = 'product_variants' THEN
    IF (NEW.selling_price IS DISTINCT FROM OLD.selling_price OR NEW.mrp IS DISTINCT FROM OLD.mrp) THEN
      IF NOT (public.has_permission('catalog.manage') OR public.has_permission('products.edit_pricing')) THEN
        RAISE EXCEPTION 'Insufficient permission to modify variant pricing.'
          USING ERRCODE = '42501';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_protect_products_pricing ON public.products;
CREATE TRIGGER trg_protect_products_pricing
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.protect_product_pricing();

DROP TRIGGER IF EXISTS trg_protect_variants_pricing ON public.product_variants;
CREATE TRIGGER trg_protect_variants_pricing
  BEFORE UPDATE ON public.product_variants
  FOR EACH ROW EXECUTE FUNCTION public.protect_product_pricing();

-- ============================================================================
-- 6. GRANULAR DATABASE-LEVEL RLS POLICIES (REPLACING BROAD STAFF ACCESS)
-- ============================================================================
ALTER TABLE public.user_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_ticket_replies ENABLE ROW LEVEL SECURITY;

-- user_permissions
DROP POLICY IF EXISTS "Staff read own or manage user_permissions" ON public.user_permissions;
CREATE POLICY "Staff read own or manage user_permissions"
  ON public.user_permissions FOR SELECT
  USING (
    public.has_permission('staff.manage')
    OR staff_member_id IN (SELECT id FROM public.staff_members WHERE profile_id = auth.uid())
  );

DROP POLICY IF EXISTS "Admins manage user_permissions" ON public.user_permissions;
CREATE POLICY "Admins manage user_permissions"
  ON public.user_permissions FOR ALL
  USING (public.has_permission('staff.manage') OR public.has_role(ARRAY['super_admin', 'admin']::staff_role_enum[]))
  WITH CHECK (public.has_permission('staff.manage') OR public.has_role(ARRAY['super_admin', 'admin']::staff_role_enum[]));

-- role_permissions (allow admins to manage role permissions from Admin UI)
DROP POLICY IF EXISTS "Admins manage role_permissions" ON public.role_permissions;
CREATE POLICY "Admins manage role_permissions"
  ON public.role_permissions FOR ALL
  USING (public.has_permission('staff.manage') OR public.has_role(ARRAY['super_admin', 'admin']::staff_role_enum[]))
  WITH CHECK (public.has_permission('staff.manage') OR public.has_role(ARRAY['super_admin', 'admin']::staff_role_enum[]));

-- Replace broad "Staff full access on <table>" policies with permission-gated policies
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'brands', 'categories', 'dealers', 'products', 'product_variants',
    'product_images', 'stock_movements', 'gst_settings', 'coupons',
    'customers', 'customer_addresses', 'orders', 'order_items',
    'gst_invoices', 'order_status_history', 'banners',
    'shipping_settings', 'website_settings', 'notifications'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Staff full access on %I" ON public.%I;', tbl, tbl);
  END LOOP;
END $$;

-- Catalog (brands, categories, products, product_variants, product_images)
CREATE POLICY "Staff read catalog products" ON public.products FOR SELECT USING (public.is_admin_or_staff());
CREATE POLICY "Staff insert catalog products" ON public.products FOR INSERT WITH CHECK (public.has_permission('catalog.manage') OR public.has_permission('products.edit'));
CREATE POLICY "Staff update catalog products" ON public.products FOR UPDATE USING (public.has_permission('catalog.manage') OR public.has_permission('products.edit'));
CREATE POLICY "Staff delete catalog products" ON public.products FOR DELETE USING (public.has_permission('catalog.manage') OR public.has_permission('products.delete'));

CREATE POLICY "Staff read variants" ON public.product_variants FOR SELECT USING (public.is_admin_or_staff());
CREATE POLICY "Staff insert variants" ON public.product_variants FOR INSERT WITH CHECK (public.has_permission('catalog.manage') OR public.has_permission('products.edit'));
CREATE POLICY "Staff update variants" ON public.product_variants FOR UPDATE USING (public.has_permission('catalog.manage') OR public.has_permission('products.edit') OR public.has_permission('inventory.adjust'));
CREATE POLICY "Staff delete variants" ON public.product_variants FOR DELETE USING (public.has_permission('catalog.manage') OR public.has_permission('products.delete'));

CREATE POLICY "Staff read product_images" ON public.product_images FOR SELECT USING (public.is_admin_or_staff());
CREATE POLICY "Staff write product_images" ON public.product_images FOR ALL USING (public.has_permission('catalog.manage') OR public.has_permission('products.edit')) WITH CHECK (public.has_permission('catalog.manage') OR public.has_permission('products.edit'));

CREATE POLICY "Staff read brands" ON public.brands FOR SELECT USING (public.is_admin_or_staff());
CREATE POLICY "Staff write brands" ON public.brands FOR ALL USING (public.has_permission('catalog.manage')) WITH CHECK (public.has_permission('catalog.manage'));

CREATE POLICY "Staff read categories" ON public.categories FOR SELECT USING (public.is_admin_or_staff());
CREATE POLICY "Staff write categories" ON public.categories FOR ALL USING (public.has_permission('catalog.manage')) WITH CHECK (public.has_permission('catalog.manage'));

-- Dealers
CREATE POLICY "Staff read dealers" ON public.dealers FOR SELECT USING (public.has_permission('dealers.manage') OR public.has_permission('inventory.view') OR public.has_permission('inventory.adjust'));
CREATE POLICY "Staff write dealers" ON public.dealers FOR ALL USING (public.has_permission('dealers.manage')) WITH CHECK (public.has_permission('dealers.manage'));

-- Stock movements
CREATE POLICY "Staff read stock_movements" ON public.stock_movements FOR SELECT USING (public.has_permission('inventory.view') OR public.has_permission('inventory.manage') OR public.has_permission('inventory.adjust'));
CREATE POLICY "Staff insert stock_movements" ON public.stock_movements FOR INSERT WITH CHECK (public.has_permission('inventory.manage') OR public.has_permission('inventory.adjust'));

-- Orders, Order Items, Status History, GST Invoices
CREATE POLICY "Staff read orders" ON public.orders FOR SELECT USING (public.has_permission('orders.view') OR public.has_permission('orders.manage') OR public.has_permission('support.view'));
CREATE POLICY "Staff update orders" ON public.orders FOR UPDATE USING (public.has_permission('orders.update_status') OR public.has_permission('orders.manage_shipment') OR public.has_permission('orders.manage'));
CREATE POLICY "Admin insert delete orders" ON public.orders FOR INSERT WITH CHECK (public.has_role(ARRAY['super_admin', 'admin']::staff_role_enum[]));
CREATE POLICY "Admin delete orders" ON public.orders FOR DELETE USING (public.has_role(ARRAY['super_admin', 'admin']::staff_role_enum[]));

CREATE POLICY "Staff read order_items" ON public.order_items FOR SELECT USING (public.has_permission('orders.view') OR public.has_permission('orders.manage') OR public.has_permission('support.view'));
CREATE POLICY "Staff read order_status_history" ON public.order_status_history FOR SELECT USING (public.has_permission('orders.view') OR public.has_permission('orders.manage') OR public.has_permission('support.view'));
CREATE POLICY "Staff insert order_status_history" ON public.order_status_history FOR INSERT WITH CHECK (public.has_permission('orders.update_status') OR public.has_permission('orders.manage'));

CREATE POLICY "Staff read gst_invoices" ON public.gst_invoices FOR SELECT USING (public.has_permission('orders.view') OR public.has_permission('orders.manage') OR public.has_permission('settings.manage'));
CREATE POLICY "Admin write gst_invoices" ON public.gst_invoices FOR ALL USING (public.has_role(ARRAY['super_admin', 'admin', 'manager']::staff_role_enum[])) WITH CHECK (public.has_role(ARRAY['super_admin', 'admin', 'manager']::staff_role_enum[]));

-- Customers & Addresses
CREATE POLICY "Staff read customers" ON public.customers FOR SELECT USING (public.has_permission('customers.view') OR public.has_permission('support.view') OR public.has_permission('orders.view'));
CREATE POLICY "Admin update customers" ON public.customers FOR UPDATE USING (public.has_role(ARRAY['super_admin', 'admin', 'manager']::staff_role_enum[]));

CREATE POLICY "Staff read customer_addresses" ON public.customer_addresses FOR SELECT USING (public.has_permission('customers.view') OR public.has_permission('orders.view') OR public.has_permission('support.view'));

-- Coupons, Banners, Settings
CREATE POLICY "Staff read coupons" ON public.coupons FOR SELECT USING (public.is_admin_or_staff());
CREATE POLICY "Staff write coupons" ON public.coupons FOR ALL USING (public.has_permission('coupons.manage')) WITH CHECK (public.has_permission('coupons.manage'));

CREATE POLICY "Staff read banners" ON public.banners FOR SELECT USING (public.is_admin_or_staff());
CREATE POLICY "Staff write banners" ON public.banners FOR ALL USING (public.has_permission('catalog.manage') OR public.has_permission('settings.manage')) WITH CHECK (public.has_permission('catalog.manage') OR public.has_permission('settings.manage'));

CREATE POLICY "Staff read settings" ON public.gst_settings FOR SELECT USING (public.is_admin_or_staff());
CREATE POLICY "Staff write gst_settings" ON public.gst_settings FOR ALL USING (public.has_permission('settings.manage')) WITH CHECK (public.has_permission('settings.manage'));

CREATE POLICY "Staff read shipping_settings" ON public.shipping_settings FOR SELECT USING (public.is_admin_or_staff());
CREATE POLICY "Staff write shipping_settings" ON public.shipping_settings FOR ALL USING (public.has_permission('settings.manage')) WITH CHECK (public.has_permission('settings.manage'));

CREATE POLICY "Staff read website_settings" ON public.website_settings FOR SELECT USING (public.is_admin_or_staff());
CREATE POLICY "Staff write website_settings" ON public.website_settings FOR ALL USING (public.has_permission('settings.manage')) WITH CHECK (public.has_permission('settings.manage'));

-- Notifications
CREATE POLICY "Staff read notifications" ON public.notifications FOR SELECT USING (
  public.is_admin_or_staff()
  AND (
    target_staff_id IS NULL
    OR target_staff_id IN (SELECT id FROM public.staff_members WHERE profile_id = auth.uid())
  )
);
CREATE POLICY "Staff update notifications" ON public.notifications FOR UPDATE USING (public.is_admin_or_staff());
CREATE POLICY "Staff insert notifications" ON public.notifications FOR INSERT WITH CHECK (public.is_admin_or_staff());

-- Staff Tasks
CREATE POLICY "Staff read tasks" ON public.staff_tasks FOR SELECT USING (
  public.has_permission('tasks.manage')
  OR assigned_to IN (SELECT id FROM public.staff_members WHERE profile_id = auth.uid())
);
CREATE POLICY "Managers write tasks" ON public.staff_tasks FOR INSERT WITH CHECK (public.has_permission('tasks.manage'));
CREATE POLICY "Managers delete tasks" ON public.staff_tasks FOR DELETE USING (public.has_permission('tasks.manage'));
CREATE POLICY "Staff update own or managed tasks" ON public.staff_tasks FOR UPDATE USING (
  public.has_permission('tasks.manage')
  OR assigned_to IN (SELECT id FROM public.staff_members WHERE profile_id = auth.uid())
);

-- Support Tickets & Replies
CREATE POLICY "Staff read support_tickets" ON public.support_tickets FOR SELECT USING (public.has_permission('support.view'));
CREATE POLICY "Staff insert support_tickets" ON public.support_tickets FOR INSERT WITH CHECK (public.has_permission('support.view') OR public.has_permission('support.reply'));
CREATE POLICY "Staff update support_tickets" ON public.support_tickets FOR UPDATE USING (public.has_permission('support.reply') OR public.has_permission('support.resolve'));

CREATE POLICY "Staff read ticket_replies" ON public.support_ticket_replies FOR SELECT USING (public.has_permission('support.view'));
CREATE POLICY "Staff insert ticket_replies" ON public.support_ticket_replies FOR INSERT WITH CHECK (public.has_permission('support.reply') OR public.has_permission('support.resolve'));

-- Activity logs: staff read own or all if permitted
DROP POLICY IF EXISTS "Staff read activity_logs" ON public.activity_logs;
CREATE POLICY "Staff read activity_logs" ON public.activity_logs FOR SELECT USING (
  public.has_permission('activity.view_all')
  OR public.has_permission('logs.view')
  OR (public.is_admin_or_staff() AND actor_id = auth.uid())
);

-- ============================================================================
-- 7. SERVER-SIDE RPCs FOR STAFF OPERATIONS & PERFORMANCE
-- ============================================================================

-- 7.1 Staff Order Status & Shipment Update RPC
CREATE OR REPLACE FUNCTION public.staff_update_order_status(
  p_order_id UUID,
  p_new_status order_status_enum,
  p_comment TEXT DEFAULT NULL,
  p_courier_partner TEXT DEFAULT NULL,
  p_tracking_number TEXT DEFAULT NULL,
  p_tracking_url TEXT DEFAULT NULL
)
RETURNS public.orders AS $$
DECLARE
  v_old_order public.orders;
  v_updated public.orders;
  v_actor_role TEXT;
  v_actor_email TEXT;
BEGIN
  IF NOT (
    public.has_permission('orders.update_status')
    OR public.has_permission('orders.manage_shipment')
    OR public.has_permission('orders.manage')
  ) THEN
    RAISE EXCEPTION 'Insufficient permissions to update orders.' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_old_order FROM public.orders WHERE id = p_order_id;
  IF v_old_order.id IS NULL THEN
    RAISE EXCEPTION 'Order not found.' USING ERRCODE = 'P0002';
  END IF;

  UPDATE public.orders
  SET
    status = COALESCE(p_new_status, status),
    courier_partner = COALESCE(NULLIF(TRIM(p_courier_partner), ''), courier_partner),
    tracking_number = COALESCE(NULLIF(TRIM(p_tracking_number), ''), tracking_number),
    tracking_url = COALESCE(NULLIF(TRIM(p_tracking_url), ''), tracking_url)
  WHERE id = p_order_id
  RETURNING * INTO v_updated;

  IF p_new_status IS DISTINCT FROM v_old_order.status THEN
    INSERT INTO public.order_status_history (order_id, old_status, new_status, comment, changed_by)
    VALUES (p_order_id, v_old_order.status, p_new_status, p_comment, auth.uid());
  END IF;

  SELECT sm.role::TEXT, p.email
  INTO v_actor_role, v_actor_email
  FROM public.staff_members sm
  JOIN public.profiles p ON p.id = sm.profile_id
  WHERE sm.profile_id = auth.uid();

  INSERT INTO public.activity_logs (actor_id, actor_email, actor_role, action, entity_type, entity_id, details)
  VALUES (
    auth.uid(),
    v_actor_email,
    v_actor_role,
    'staff_update_order',
    'order',
    p_order_id::TEXT,
    jsonb_build_object(
      'order_number', v_updated.order_number,
      'old_status', v_old_order.status,
      'new_status', v_updated.status,
      'courier_partner', v_updated.courier_partner,
      'tracking_number', v_updated.tracking_number
    )
  );

  RETURN v_updated;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 7.2 Staff Performance Summary RPC (Admin/Manager)
CREATE OR REPLACE FUNCTION public.get_staff_performance_summary(p_days INTEGER DEFAULT 30)
RETURNS TABLE(
  staff_member_id UUID,
  profile_id UUID,
  full_name TEXT,
  email TEXT,
  role staff_role_enum,
  department TEXT,
  orders_updated BIGINT,
  shipments_dispatched BIGINT,
  tasks_completed BIGINT,
  tickets_resolved BIGINT,
  total_actions BIGINT
) AS $$
BEGIN
  IF NOT (public.has_permission('activity.view_all') OR public.has_role(ARRAY['super_admin', 'admin', 'manager']::staff_role_enum[])) THEN
    RAISE EXCEPTION 'Insufficient permissions to view staff performance.' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT
    sm.id AS staff_member_id,
    sm.profile_id,
    COALESCE(p.full_name, p.email) AS full_name,
    p.email,
    sm.role,
    sm.department,
    (
      SELECT COUNT(*) FROM public.order_status_history osh
      WHERE osh.changed_by = sm.profile_id
        AND osh.created_at >= NOW() - (p_days || ' days')::INTERVAL
    ) AS orders_updated,
    (
      SELECT COUNT(*) FROM public.order_status_history osh
      WHERE osh.changed_by = sm.profile_id
        AND osh.new_status = 'shipped'
        AND osh.created_at >= NOW() - (p_days || ' days')::INTERVAL
    ) AS shipments_dispatched,
    (
      SELECT COUNT(*) FROM public.staff_tasks st
      WHERE st.assigned_to = sm.id
        AND st.status = 'completed'
        AND st.completed_at >= NOW() - (p_days || ' days')::INTERVAL
    ) AS tasks_completed,
    (
      SELECT COUNT(*) FROM public.support_tickets stk
      WHERE stk.resolved_by = sm.profile_id
        AND stk.status IN ('resolved', 'closed')
        AND stk.resolved_at >= NOW() - (p_days || ' days')::INTERVAL
    ) AS tickets_resolved,
    (
      SELECT COUNT(*) FROM public.activity_logs al
      WHERE al.actor_id = sm.profile_id
        AND al.created_at >= NOW() - (p_days || ' days')::INTERVAL
    ) AS total_actions
  FROM public.staff_members sm
  JOIN public.profiles p ON p.id = sm.profile_id
  ORDER BY total_actions DESC, full_name ASC;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;
