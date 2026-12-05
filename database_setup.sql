-- ============================================================================
-- MOBILEDESK — CONSOLIDATED SUPABASE / POSTGRESQL DATABASE SETUP
-- Phase 1: Admin Panel & Core E-Commerce Schema
-- Execute this entire script in the Supabase SQL Editor.
-- ============================================================================

-- ============================================================================
-- SECTION 1: EXTENSIONS & ENUMS / LOOKUP TYPES
-- ============================================================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

DO $$ BEGIN
  CREATE TYPE staff_role_enum AS ENUM (
    'super_admin',
    'admin',
    'manager',
    'order_manager',
    'support_staff'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE order_status_enum AS ENUM (
    'order_placed',
    'payment_confirmed',
    'processing',
    'packed',
    'shipped',
    'out_for_delivery',
    'delivered',
    'cancelled',
    'return_requested',
    'refunded'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE payment_status_enum AS ENUM (
    'pending',
    'successful',
    'failed',
    'cancelled',
    'refunded',
    'partially_refunded'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE discount_type_enum AS ENUM (
    'percentage',
    'fixed'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE stock_movement_type_enum AS ENUM (
    'purchase',
    'adjustment',
    'order_deduction',
    'return_restock',
    'damaged'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE notification_type_enum AS ENUM (
    'low_stock',
    'new_order',
    'return_request',
    'system'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ============================================================================
-- SECTION 2: CORE AUTH, ROLES & STAFF TABLES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT,
  phone TEXT,
  avatar_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug staff_role_enum UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  module TEXT NOT NULL,
  description TEXT
);

CREATE TABLE IF NOT EXISTS public.role_permissions (
  role_id UUID NOT NULL REFERENCES public.roles(id) ON DELETE CASCADE,
  permission_id UUID NOT NULL REFERENCES public.permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE IF NOT EXISTS public.staff_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID UNIQUE NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role staff_role_enum NOT NULL DEFAULT 'support_staff',
  department TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_email TEXT,
  actor_role TEXT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  details JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- SECTION 3: CATALOG & SOURCING TABLES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.brands (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  logo_url TEXT,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  image_url TEXT,
  parent_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.dealers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_name TEXT NOT NULL,
  contact_person TEXT,
  email TEXT,
  phone TEXT NOT NULL,
  gstin TEXT,
  address TEXT,
  city TEXT,
  state TEXT,
  notes TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  brand_id UUID REFERENCES public.brands(id) ON DELETE SET NULL,
  category_id UUID REFERENCES public.categories(id) ON DELETE RESTRICT,
  dealer_id UUID REFERENCES public.dealers(id) ON DELETE SET NULL,
  description TEXT NOT NULL DEFAULT '',
  specifications JSONB NOT NULL DEFAULT '{}'::jsonb,
  warranty TEXT,
  hsn_code TEXT,
  gst_rate NUMERIC(5,2) NOT NULL DEFAULT 18.00 CHECK (gst_rate >= 0 AND gst_rate <= 28),
  mrp NUMERIC(12,2) NOT NULL CHECK (mrp >= 0),
  selling_price NUMERIC(12,2) NOT NULL CHECK (selling_price >= 0),
  discount_percent NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (discount_percent >= 0 AND discount_percent <= 100),
  badge TEXT,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.product_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  sku TEXT UNIQUE NOT NULL,
  variant_name TEXT NOT NULL,
  color TEXT,
  storage TEXT,
  ram TEXT,
  attributes JSONB NOT NULL DEFAULT '{}'::jsonb,
  mrp NUMERIC(12,2) NOT NULL CHECK (mrp >= 0),
  selling_price NUMERIC(12,2) NOT NULL CHECK (selling_price >= 0),
  purchase_cost NUMERIC(12,2) DEFAULT 0 CHECK (purchase_cost >= 0),
  stock_qty INTEGER NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
  low_stock_threshold INTEGER NOT NULL DEFAULT 5 CHECK (low_stock_threshold >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.product_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  variant_id UUID REFERENCES public.product_variants(id) ON DELETE SET NULL,
  image_url TEXT NOT NULL,
  alt_text TEXT,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- SECTION 4: INVENTORY & STOCK MANAGEMENT
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.stock_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  variant_id UUID NOT NULL REFERENCES public.product_variants(id) ON DELETE CASCADE,
  dealer_id UUID REFERENCES public.dealers(id) ON DELETE SET NULL,
  movement_type stock_movement_type_enum NOT NULL,
  quantity_change INTEGER NOT NULL,
  previous_qty INTEGER NOT NULL DEFAULT 0,
  new_qty INTEGER NOT NULL DEFAULT 0,
  unit_cost NUMERIC(12,2) DEFAULT 0,
  reference_no TEXT,
  notes TEXT,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- SECTION 5: TAX & PRICING CONFIGURATION
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.gst_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  legal_name TEXT NOT NULL,
  trade_name TEXT NOT NULL DEFAULT 'Mobiledesk',
  gstin TEXT NOT NULL,
  state_name TEXT NOT NULL,
  state_code TEXT NOT NULL,
  registered_address TEXT NOT NULL,
  default_gst_rate NUMERIC(5,2) NOT NULL DEFAULT 18.00,
  invoice_prefix TEXT NOT NULL DEFAULT 'MD-INV-',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.coupons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  description TEXT,
  discount_type discount_type_enum NOT NULL DEFAULT 'percentage',
  discount_value NUMERIC(12,2) NOT NULL CHECK (discount_value > 0),
  min_order_value NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (min_order_value >= 0),
  max_discount_amount NUMERIC(12,2) CHECK (max_discount_amount IS NULL OR max_discount_amount >= 0),
  usage_limit INTEGER CHECK (usage_limit IS NULL OR usage_limit > 0),
  used_count INTEGER NOT NULL DEFAULT 0 CHECK (used_count >= 0),
  valid_from TIMESTAMPTZ,
  valid_until TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- SECTION 6: ORDERS, INVOICES & CUSTOMERS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID UNIQUE REFERENCES public.profiles(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT,
  is_guest BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.customer_addresses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  line1 TEXT NOT NULL,
  line2 TEXT,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  pincode TEXT NOT NULL,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT UNIQUE NOT NULL,
  customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
  coupon_id UUID REFERENCES public.coupons(id) ON DELETE SET NULL,
  status order_status_enum NOT NULL DEFAULT 'order_placed',
  payment_status payment_status_enum NOT NULL DEFAULT 'pending',
  subtotal NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
  discount_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
  shipping_charge NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (shipping_charge >= 0),
  cgst_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (cgst_amount >= 0),
  sgst_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (sgst_amount >= 0),
  igst_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (igst_amount >= 0),
  total_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
  shipping_address_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  billing_address_snapshot JSONB DEFAULT '{}'::jsonb,
  courier_partner TEXT,
  tracking_number TEXT,
  tracking_url TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  variant_id UUID REFERENCES public.product_variants(id) ON DELETE SET NULL,
  product_name_snapshot TEXT NOT NULL,
  variant_name_snapshot TEXT,
  sku_snapshot TEXT NOT NULL,
  hsn_code_snapshot TEXT,
  dealer_name_snapshot TEXT,
  unit_price NUMERIC(12,2) NOT NULL CHECK (unit_price >= 0),
  gst_rate_snapshot NUMERIC(5,2) NOT NULL DEFAULT 18.00,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  line_total NUMERIC(12,2) NOT NULL CHECK (line_total >= 0)
);

CREATE TABLE IF NOT EXISTS public.gst_invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number TEXT UNIQUE NOT NULL,
  order_id UUID UNIQUE NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  seller_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  buyer_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  tax_breakdown JSONB NOT NULL DEFAULT '{}'::jsonb,
  subtotal NUMERIC(12,2) NOT NULL DEFAULT 0,
  total_tax NUMERIC(12,2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  pdf_url TEXT,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.order_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  old_status order_status_enum,
  new_status order_status_enum NOT NULL,
  comment TEXT,
  changed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- SECTION 7: CONTENT, SETTINGS & NOTIFICATIONS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.banners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  subtitle TEXT,
  eyebrow TEXT,
  cta_label TEXT,
  cta_url TEXT,
  image_url TEXT NOT NULL,
  placement TEXT NOT NULL DEFAULT 'hero',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.shipping_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  free_shipping_threshold NUMERIC(12,2) NOT NULL DEFAULT 999.00,
  standard_rate NUMERIC(12,2) NOT NULL DEFAULT 79.00,
  express_rate NUMERIC(12,2) NOT NULL DEFAULT 149.00,
  courier_partner TEXT NOT NULL DEFAULT 'Configurable Courier Partner (Placeholder)',
  estimated_delivery_days TEXT NOT NULL DEFAULT '3-6 business days',
  serviceable_pincodes JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_pan_india BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.website_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_name TEXT NOT NULL DEFAULT 'Mobiledesk',
  tagline TEXT NOT NULL DEFAULT 'Precision Tech, Built for Everyday India (Placeholder)',
  logo_url TEXT,
  support_email TEXT NOT NULL DEFAULT 'support@mobiledesk.example',
  whatsapp_number TEXT NOT NULL DEFAULT '+91-9000000000',
  social_links JSONB NOT NULL DEFAULT '{}'::jsonb,
  return_window_days INTEGER NOT NULL DEFAULT 7,
  return_policy_summary TEXT NOT NULL DEFAULT '7-day return policy subject to product condition & eligibility.',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type notification_type_enum NOT NULL DEFAULT 'system',
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  entity_type TEXT,
  entity_id TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- SECTION 8: FUNCTIONS & TRIGGERS
-- ============================================================================

-- 8.1 Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at triggers
DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'profiles', 'staff_members', 'brands', 'categories', 'dealers',
    'products', 'product_variants', 'coupons', 'customers',
    'customer_addresses', 'orders', 'banners', 'gst_settings',
    'shipping_settings', 'website_settings'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', t, t);
    EXECUTE format('CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();', t, t);
  END LOOP;
END $$;

-- 8.2 Auto-create profile when a new auth.users row is created
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 8.3 Apply stock movement to product_variants.stock_qty & record previous/new qty
CREATE OR REPLACE FUNCTION public.apply_stock_movement()
RETURNS TRIGGER AS $$
DECLARE
  current_stock INTEGER;
  updated_stock INTEGER;
  v_sku TEXT;
  v_threshold INTEGER;
  v_product_name TEXT;
BEGIN
  SELECT pv.stock_qty, pv.sku, pv.low_stock_threshold, p.name
  INTO current_stock, v_sku, v_threshold, v_product_name
  FROM public.product_variants pv
  JOIN public.products p ON p.id = pv.product_id
  WHERE pv.id = NEW.variant_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Product variant % not found', NEW.variant_id;
  END IF;

  updated_stock := current_stock + NEW.quantity_change;
  IF updated_stock < 0 THEN
    RAISE EXCEPTION 'Insufficient stock for SKU % (current: %, change: %)', v_sku, current_stock, NEW.quantity_change;
  END IF;

  NEW.previous_qty := current_stock;
  NEW.new_qty := updated_stock;

  UPDATE public.product_variants
  SET stock_qty = updated_stock
  WHERE id = NEW.variant_id;

  IF updated_stock <= v_threshold THEN
    INSERT INTO public.notifications (type, title, message, entity_type, entity_id)
    VALUES (
      'low_stock',
      'Low Stock Alert: ' || v_sku,
      format('%s (SKU: %s) has %s units left (threshold: %s).', v_product_name, v_sku, updated_stock, v_threshold),
      'product_variant',
      NEW.variant_id::text
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_apply_stock_movement ON public.stock_movements;
CREATE TRIGGER trg_apply_stock_movement
  BEFORE INSERT ON public.stock_movements
  FOR EACH ROW EXECUTE FUNCTION public.apply_stock_movement();

-- 8.4 Low-stock alert if stock_qty is directly updated below threshold
CREATE OR REPLACE FUNCTION public.check_variant_low_stock()
RETURNS TRIGGER AS $$
DECLARE
  v_product_name TEXT;
BEGIN
  IF NEW.stock_qty <= NEW.low_stock_threshold AND (OLD.stock_qty IS NULL OR OLD.stock_qty > NEW.low_stock_threshold) THEN
    SELECT name INTO v_product_name FROM public.products WHERE id = NEW.product_id;
    INSERT INTO public.notifications (type, title, message, entity_type, entity_id)
    VALUES (
      'low_stock',
      'Low Stock Alert: ' || NEW.sku,
      format('%s (SKU: %s) reached %s units (threshold: %s).', COALESCE(v_product_name, 'Product'), NEW.sku, NEW.stock_qty, NEW.low_stock_threshold),
      'product_variant',
      NEW.id::text
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_check_variant_low_stock ON public.product_variants;
CREATE TRIGGER trg_check_variant_low_stock
  AFTER UPDATE OF stock_qty ON public.product_variants
  FOR EACH ROW EXECUTE FUNCTION public.check_variant_low_stock();

-- 8.5 Helper RPC for order stock deduction / restoration
CREATE OR REPLACE FUNCTION public.adjust_variant_stock(
  p_variant_id UUID,
  p_quantity_change INTEGER,
  p_movement_type stock_movement_type_enum,
  p_reference_no TEXT DEFAULT NULL,
  p_notes TEXT DEFAULT NULL,
  p_dealer_id UUID DEFAULT NULL,
  p_actor_id UUID DEFAULT NULL
)
RETURNS public.stock_movements AS $$
DECLARE
  v_row public.stock_movements;
BEGIN
  INSERT INTO public.stock_movements (
    variant_id, dealer_id, movement_type, quantity_change, reference_no, notes, created_by
  ) VALUES (
    p_variant_id, p_dealer_id, p_movement_type, p_quantity_change, p_reference_no, p_notes, COALESCE(p_actor_id, auth.uid())
  )
  RETURNING * INTO v_row;

  RETURN v_row;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- SECTION 9: INDEXES & CONSTRAINTS
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_brand ON public.products(brand_id);
CREATE INDEX IF NOT EXISTS idx_products_active_featured ON public.products(is_active, is_featured);
CREATE INDEX IF NOT EXISTS idx_variants_product ON public.product_variants(product_id);
CREATE INDEX IF NOT EXISTS idx_variants_stock ON public.product_variants(stock_qty, low_stock_threshold);
CREATE INDEX IF NOT EXISTS idx_images_product ON public.product_images(product_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_stock_movements_variant ON public.stock_movements(variant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_customer ON public.orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON public.order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_created ON public.activity_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_unread ON public.notifications(is_read, created_at DESC);

-- ============================================================================
-- SECTION 10: ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

-- Helper functions for RLS
CREATE OR REPLACE FUNCTION public.is_admin_or_staff()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.staff_members sm
    WHERE sm.profile_id = auth.uid()
      AND sm.is_active = TRUE
  );
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.has_role(allowed_roles staff_role_enum[])
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.staff_members sm
    WHERE sm.profile_id = auth.uid()
      AND sm.is_active = TRUE
      AND (sm.role = 'super_admin' OR sm.role = ANY(allowed_roles))
  );
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dealers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gst_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gst_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.banners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipping_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.website_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Profiles policies
DROP POLICY IF EXISTS "Users can view own profile or staff can view all" ON public.profiles;
CREATE POLICY "Users can view own profile or staff can view all"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.is_admin_or_staff());

DROP POLICY IF EXISTS "Staff can update profiles" ON public.profiles;
CREATE POLICY "Staff can update profiles"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id OR public.has_role(ARRAY['super_admin', 'admin']::staff_role_enum[]));

-- Roles & permissions readable by staff
DROP POLICY IF EXISTS "Staff can read roles" ON public.roles;
CREATE POLICY "Staff can read roles" ON public.roles FOR SELECT USING (public.is_admin_or_staff());

DROP POLICY IF EXISTS "Staff can read permissions" ON public.permissions;
CREATE POLICY "Staff can read permissions" ON public.permissions FOR SELECT USING (public.is_admin_or_staff());

DROP POLICY IF EXISTS "Staff can read role_permissions" ON public.role_permissions;
CREATE POLICY "Staff can read role_permissions" ON public.role_permissions FOR SELECT USING (public.is_admin_or_staff());

-- Staff management (Super Admin & Admin manage; all active staff can view own row)
DROP POLICY IF EXISTS "Staff can read staff_members" ON public.staff_members;
CREATE POLICY "Staff can read staff_members"
  ON public.staff_members FOR SELECT
  USING (profile_id = auth.uid() OR public.is_admin_or_staff());

DROP POLICY IF EXISTS "Admins manage staff_members" ON public.staff_members;
CREATE POLICY "Admins manage staff_members"
  ON public.staff_members FOR ALL
  USING (public.has_role(ARRAY['super_admin', 'admin']::staff_role_enum[]))
  WITH CHECK (public.has_role(ARRAY['super_admin', 'admin']::staff_role_enum[]));

-- Activity logs (append-only for staff, readable by staff)
DROP POLICY IF EXISTS "Staff read activity_logs" ON public.activity_logs;
CREATE POLICY "Staff read activity_logs" ON public.activity_logs FOR SELECT USING (public.is_admin_or_staff());

DROP POLICY IF EXISTS "Staff insert activity_logs" ON public.activity_logs;
CREATE POLICY "Staff insert activity_logs" ON public.activity_logs FOR INSERT WITH CHECK (public.is_admin_or_staff());

-- Admin/Staff full access policies for operational tables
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
    EXECUTE format(
      'CREATE POLICY "Staff full access on %I" ON public.%I FOR ALL USING (public.is_admin_or_staff()) WITH CHECK (public.is_admin_or_staff());',
      tbl, tbl
    );
  END LOOP;
END $$;

-- ============================================================================
-- SECTION 11: STORAGE BUCKETS & POLICIES
-- ============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('product-images', 'product-images', TRUE),
  ('banners', 'banners', TRUE),
  ('brand-logos', 'brand-logos', TRUE),
  ('invoices', 'invoices', FALSE)
ON CONFLICT (id) DO NOTHING;

-- Public read for public storefront buckets
DROP POLICY IF EXISTS "Public read product-images" ON storage.objects;
CREATE POLICY "Public read product-images"
  ON storage.objects FOR SELECT
  USING (bucket_id IN ('product-images', 'banners', 'brand-logos'));

-- Staff upload/update/delete for all admin buckets
DROP POLICY IF EXISTS "Staff manage storage objects" ON storage.objects;
CREATE POLICY "Staff manage storage objects"
  ON storage.objects FOR ALL
  USING (bucket_id IN ('product-images', 'banners', 'brand-logos', 'invoices') AND public.is_admin_or_staff())
  WITH CHECK (bucket_id IN ('product-images', 'banners', 'brand-logos', 'invoices') AND public.is_admin_or_staff());

-- ============================================================================
-- SECTION 12: INITIAL SEED DATA (PLACEHOLDERS CLEARLY MARKED)
-- ============================================================================

-- Default Staff Roles
INSERT INTO public.roles (slug, name, description) VALUES
  ('super_admin', 'Super Admin', 'Full business control and system configuration'),
  ('admin', 'Admin', 'Manage products, customers, staff, and operations'),
  ('manager', 'Manager', 'Monitor operations, inventory, and analytics'),
  ('order_manager', 'Order Manager', 'Process orders, packing, and shipping updates'),
  ('support_staff', 'Support Staff', 'Handle customer enquiries and order status lookups')
ON CONFLICT (slug) DO NOTHING;

-- Default Permissions
INSERT INTO public.permissions (code, module, description) VALUES
  ('dashboard.view', 'dashboard', 'View business KPIs and analytics'),
  ('catalog.manage', 'catalog', 'Create and edit products, variants, brands, categories'),
  ('dealers.manage', 'dealers', 'Manage wholesalers and distributors'),
  ('inventory.manage', 'inventory', 'Receive and adjust stock'),
  ('orders.manage', 'orders', 'Update order status and shipments'),
  ('customers.view', 'customers', 'View customer directory and order history'),
  ('coupons.manage', 'coupons', 'Create and manage promotional coupons'),
  ('staff.manage', 'staff', 'Manage staff accounts and roles'),
  ('settings.manage', 'settings', 'Modify GST, shipping, and website settings'),
  ('logs.view', 'logs', 'View audit activity logs')
ON CONFLICT (code) DO NOTHING;

-- Default Website Settings (Placeholder)
INSERT INTO public.website_settings (store_name, tagline, support_email, whatsapp_number, return_window_days)
SELECT
  'Mobiledesk',
  'Precision Tech, Built for Everyday India (Placeholder)',
  'support@mobiledesk.example',
  '+91-9000000000',
  7
WHERE NOT EXISTS (SELECT 1 FROM public.website_settings);

-- Default GST Settings (Placeholder — replace with verified GSTIN)
INSERT INTO public.gst_settings (legal_name, trade_name, gstin, state_name, state_code, registered_address, default_gst_rate)
SELECT
  'Mobiledesk Electronics Pvt. Ltd. (Placeholder)',
  'Mobiledesk',
  '27AABCM0000A1Z5',
  'Maharashtra',
  '27',
  '101 Tech Park, Mumbai, Maharashtra 400001 (Placeholder)',
  18.00
WHERE NOT EXISTS (SELECT 1 FROM public.gst_settings);

-- Default Shipping Settings (Placeholder)
INSERT INTO public.shipping_settings (free_shipping_threshold, standard_rate, express_rate, courier_partner, estimated_delivery_days)
SELECT
  999.00,
  79.00,
  149.00,
  'Configurable Courier Partner (Placeholder)',
  '3-6 business days'
WHERE NOT EXISTS (SELECT 1 FROM public.shipping_settings);

-- Sample Placeholder Categories (from PROJECT_OVERVIEW.md illustrative suggestions)
INSERT INTO public.categories (name, slug, description, sort_order) VALUES
  ('Smartphones (Placeholder)', 'smartphones', 'Android and iOS smartphones', 1),
  ('Audio (Placeholder)', 'audio', 'Headphones, earbuds, and speakers', 2),
  ('Wearables (Placeholder)', 'wearables', 'Smartwatches and fitness bands', 3),
  ('Accessories (Placeholder)', 'accessories', 'Chargers, cables, power banks, and cases', 4),
  ('Laptops (Placeholder)', 'laptops', 'Student, business, and gaming laptops', 5),
  ('Smart Home (Placeholder)', 'smart-home', 'Cameras, smart lights, and connected devices', 6)
ON CONFLICT (slug) DO NOTHING;

-- Sample Placeholder Brands
INSERT INTO public.brands (name, slug, description) VALUES
  ('Mobiledesk Essentials (Placeholder)', 'mobiledesk-essentials', 'Placeholder brand — replace with actual stocked brands'),
  ('SoundCore Tech (Placeholder)', 'soundcore-tech', 'Placeholder audio brand')
ON CONFLICT (slug) DO NOTHING;
