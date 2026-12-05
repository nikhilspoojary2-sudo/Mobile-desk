-- ============================================================================
-- MOBILEDESK — PHASE 2: CUSTOMER STOREFRONT MIGRATION & CHECKOUT RPCs
-- Execute this entire script in the Supabase SQL Editor.
-- ============================================================================

-- ============================================================================
-- 1. REVIEWS & WISHLISTS TABLES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewer_name TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  title TEXT,
  comment TEXT NOT NULL,
  photos TEXT[] NOT NULL DEFAULT '{}'::TEXT[],
  is_verified_purchase BOOLEAN NOT NULL DEFAULT FALSE,
  is_approved BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reviews_product ON public.reviews(product_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.wishlists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, product_id)
);

-- ============================================================================
-- 2. REVIEW PHOTOS STORAGE BUCKET
-- ============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('review-photos', 'review-photos', TRUE)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read review-photos" ON storage.objects;
CREATE POLICY "Public read review-photos"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'review-photos');

DROP POLICY IF EXISTS "Authenticated upload review-photos" ON storage.objects;
CREATE POLICY "Authenticated upload review-photos"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'review-photos' AND auth.role() = 'authenticated');

-- ============================================================================
-- 3. PUBLIC STOREFRONT & CUSTOMER RLS POLICIES
-- ============================================================================
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlists ENABLE ROW LEVEL SECURITY;

-- Public storefront read access for active catalog & settings
DROP POLICY IF EXISTS "Public read active brands" ON public.brands;
CREATE POLICY "Public read active brands" ON public.brands FOR SELECT USING (is_active = TRUE);

DROP POLICY IF EXISTS "Public read active categories" ON public.categories;
CREATE POLICY "Public read active categories" ON public.categories FOR SELECT USING (is_active = TRUE);

DROP POLICY IF EXISTS "Public read active products" ON public.products;
CREATE POLICY "Public read active products" ON public.products FOR SELECT USING (is_active = TRUE);

DROP POLICY IF EXISTS "Public read active variants" ON public.product_variants;
CREATE POLICY "Public read active variants" ON public.product_variants FOR SELECT USING (is_active = TRUE);

DROP POLICY IF EXISTS "Public read product images" ON public.product_images;
CREATE POLICY "Public read product images" ON public.product_images FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "Public read active banners" ON public.banners;
CREATE POLICY "Public read active banners" ON public.banners FOR SELECT USING (is_active = TRUE);

DROP POLICY IF EXISTS "Public read active coupons" ON public.coupons;
CREATE POLICY "Public read active coupons" ON public.coupons FOR SELECT USING (is_active = TRUE);

DROP POLICY IF EXISTS "Public read website_settings" ON public.website_settings;
CREATE POLICY "Public read website_settings" ON public.website_settings FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "Public read shipping_settings" ON public.shipping_settings;
CREATE POLICY "Public read shipping_settings" ON public.shipping_settings FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "Public read gst_settings" ON public.gst_settings;
CREATE POLICY "Public read gst_settings" ON public.gst_settings FOR SELECT USING (TRUE);

-- Reviews & Wishlists policies
DROP POLICY IF EXISTS "Public read approved reviews" ON public.reviews;
CREATE POLICY "Public read approved reviews" ON public.reviews FOR SELECT USING (is_approved = TRUE);

DROP POLICY IF EXISTS "Authenticated users create reviews" ON public.reviews;
CREATE POLICY "Authenticated users create reviews" ON public.reviews FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own wishlists" ON public.wishlists;
CREATE POLICY "Users manage own wishlists" ON public.wishlists FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Customer own account, addresses, and orders
DROP POLICY IF EXISTS "Customers read own record" ON public.customers;
CREATE POLICY "Customers read own record" ON public.customers FOR SELECT USING (profile_id = auth.uid());

DROP POLICY IF EXISTS "Customers insert own record" ON public.customers;
CREATE POLICY "Customers insert own record" ON public.customers FOR INSERT WITH CHECK (profile_id = auth.uid());

DROP POLICY IF EXISTS "Customers update own record" ON public.customers;
CREATE POLICY "Customers update own record" ON public.customers FOR UPDATE USING (profile_id = auth.uid());

DROP POLICY IF EXISTS "Customers manage own addresses" ON public.customer_addresses;
CREATE POLICY "Customers manage own addresses" ON public.customer_addresses FOR ALL
  USING (customer_id IN (SELECT id FROM public.customers WHERE profile_id = auth.uid()))
  WITH CHECK (customer_id IN (SELECT id FROM public.customers WHERE profile_id = auth.uid()));

DROP POLICY IF EXISTS "Customers read own orders" ON public.orders;
CREATE POLICY "Customers read own orders" ON public.orders FOR SELECT
  USING (customer_id IN (SELECT id FROM public.customers WHERE profile_id = auth.uid()));

DROP POLICY IF EXISTS "Customers read own order_items" ON public.order_items;
CREATE POLICY "Customers read own order_items" ON public.order_items FOR SELECT
  USING (order_id IN (
    SELECT o.id FROM public.orders o
    JOIN public.customers c ON c.id = o.customer_id
    WHERE c.profile_id = auth.uid()
  ));

DROP POLICY IF EXISTS "Customers read own order_status_history" ON public.order_status_history;
CREATE POLICY "Customers read own order_status_history" ON public.order_status_history FOR SELECT
  USING (order_id IN (
    SELECT o.id FROM public.orders o
    JOIN public.customers c ON c.id = o.customer_id
    WHERE c.profile_id = auth.uid()
  ));

-- ============================================================================
-- 4. SERVER-SIDE CHECKOUT & ORDER TRACKING RPCs
-- ============================================================================
CREATE OR REPLACE FUNCTION public.place_customer_order(
  p_coupon_code TEXT DEFAULT NULL,
  p_customer_email TEXT DEFAULT NULL,
  p_customer_name TEXT DEFAULT NULL,
  p_customer_phone TEXT DEFAULT NULL,
  p_items JSONB DEFAULT '[]'::jsonb,
  p_shipping_address JSONB DEFAULT '{}'::jsonb,
  p_shipping_method TEXT DEFAULT 'standard'
)
RETURNS JSONB AS $$
DECLARE
  v_email TEXT;
  v_name TEXT;
  v_phone TEXT;
  v_customer_id UUID;
  v_order_id UUID;
  v_order_number TEXT;
  v_item JSONB;
  v_variant_id UUID;
  v_qty INTEGER;
  v_variant RECORD;
  v_subtotal NUMERIC(12,2) := 0;
  v_line_total NUMERIC(12,2);
  v_total_gst NUMERIC(12,2) := 0;
  v_discount NUMERIC(12,2) := 0;
  v_coupon RECORD;
  v_coupon_id UUID := NULL;
  v_ship_settings RECORD;
  v_shipping_charge NUMERIC(12,2) := 0;
  v_gst_settings RECORD;
  v_is_intra_state BOOLEAN := TRUE;
  v_cgst NUMERIC(12,2) := 0;
  v_sgst NUMERIC(12,2) := 0;
  v_igst NUMERIC(12,2) := 0;
  v_total_amount NUMERIC(12,2);
  v_shipping_state TEXT;
BEGIN
  v_email := LOWER(TRIM(COALESCE(p_customer_email, '')));
  v_name := TRIM(COALESCE(p_customer_name, ''));
  v_phone := TRIM(COALESCE(p_customer_phone, ''));

  IF v_email = '' OR v_name = '' THEN
    RAISE EXCEPTION 'Customer name and email are required.';
  END IF;

  IF jsonb_typeof(p_items) IS DISTINCT FROM 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Your cart is empty.';
  END IF;

  -- Find or create customer record
  SELECT id INTO v_customer_id FROM public.customers WHERE LOWER(email) = v_email LIMIT 1;

  IF v_customer_id IS NULL THEN
    INSERT INTO public.customers (profile_id, full_name, email, phone, is_guest)
    VALUES (auth.uid(), v_name, v_email, NULLIF(v_phone, ''), auth.uid() IS NULL)
    RETURNING id INTO v_customer_id;
  ELSE
    UPDATE public.customers
    SET
      full_name = COALESCE(NULLIF(v_name, ''), full_name),
      phone = COALESCE(NULLIF(v_phone, ''), phone),
      profile_id = COALESCE(profile_id, auth.uid()),
      is_guest = CASE WHEN COALESCE(profile_id, auth.uid()) IS NOT NULL THEN FALSE ELSE is_guest END
    WHERE id = v_customer_id;
  END IF;

  -- First pass: validate stock & compute authoritative subtotal + GST
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_variant_id := (v_item->>'variant_id')::UUID;
    v_qty := COALESCE((v_item->>'quantity')::INTEGER, 0);

    IF v_variant_id IS NULL OR v_qty <= 0 THEN
      RAISE EXCEPTION 'Invalid cart item or quantity.';
    END IF;

    SELECT
      pv.id, pv.sku, pv.variant_name, pv.selling_price, pv.stock_qty, pv.is_active AS variant_active,
      p.id AS product_id, p.name AS product_name, p.hsn_code, p.gst_rate, p.is_active AS product_active
    INTO v_variant
    FROM public.product_variants pv
    JOIN public.products p ON p.id = pv.product_id
    WHERE pv.id = v_variant_id
    FOR UPDATE OF pv;

    IF v_variant.id IS NULL OR NOT v_variant.variant_active OR NOT v_variant.product_active THEN
      RAISE EXCEPTION 'One or more products in your bag are no longer available.';
    END IF;

    IF v_variant.stock_qty < v_qty THEN
      RAISE EXCEPTION 'Insufficient stock for % (%). Available: %',
        v_variant.product_name, v_variant.variant_name, v_variant.stock_qty;
    END IF;

    v_line_total := ROUND(v_variant.selling_price * v_qty, 2);
    v_subtotal := v_subtotal + v_line_total;
    v_total_gst := v_total_gst + ROUND(v_line_total - (v_line_total / (1 + COALESCE(v_variant.gst_rate, 18.00) / 100.0)), 2);
  END LOOP;

  -- Coupon validation
  IF NULLIF(TRIM(COALESCE(p_coupon_code, '')), '') IS NOT NULL THEN
    SELECT * INTO v_coupon
    FROM public.coupons
    WHERE UPPER(code) = UPPER(TRIM(p_coupon_code))
      AND is_active = TRUE
      AND (valid_from IS NULL OR valid_from <= NOW())
      AND (valid_until IS NULL OR valid_until >= NOW())
      AND (usage_limit IS NULL OR used_count < usage_limit);

    IF v_coupon.id IS NULL THEN
      RAISE EXCEPTION 'Coupon code is invalid or expired.';
    END IF;

    IF v_subtotal < COALESCE(v_coupon.min_order_value, 0) THEN
      RAISE EXCEPTION 'Minimum order value of % required for this coupon.', v_coupon.min_order_value;
    END IF;

    IF v_coupon.discount_type = 'percentage' THEN
      v_discount := ROUND((v_subtotal * v_coupon.discount_value) / 100.0, 2);
    ELSE
      v_discount := v_coupon.discount_value;
    END IF;

    IF v_coupon.max_discount_amount IS NOT NULL THEN
      v_discount := LEAST(v_discount, v_coupon.max_discount_amount);
    END IF;
    v_discount := LEAST(v_discount, v_subtotal);
    v_coupon_id := v_coupon.id;

    UPDATE public.coupons SET used_count = used_count + 1 WHERE id = v_coupon.id;
  END IF;

  -- Shipping charge
  SELECT * INTO v_ship_settings FROM public.shipping_settings LIMIT 1;
  IF COALESCE(p_shipping_method, 'standard') = 'express' THEN
    v_shipping_charge := COALESCE(v_ship_settings.express_rate, 149.00);
  ELSE
    IF v_subtotal >= COALESCE(v_ship_settings.free_shipping_threshold, 999.00) THEN
      v_shipping_charge := 0;
    ELSE
      v_shipping_charge := COALESCE(v_ship_settings.standard_rate, 79.00);
    END IF;
  END IF;

  -- GST split (CGST + SGST vs IGST)
  SELECT * INTO v_gst_settings FROM public.gst_settings LIMIT 1;
  v_shipping_state := LOWER(TRIM(COALESCE(p_shipping_address->>'state', '')));
  v_is_intra_state := (v_shipping_state = LOWER(TRIM(COALESCE(v_gst_settings.state_name, 'Maharashtra'))));

  IF v_is_intra_state THEN
    v_cgst := ROUND(v_total_gst / 2.0, 2);
    v_sgst := ROUND(v_total_gst - v_cgst, 2);
    v_igst := 0;
  ELSE
    v_cgst := 0;
    v_sgst := 0;
    v_igst := v_total_gst;
  END IF;

  v_total_amount := GREATEST(0, ROUND(v_subtotal - v_discount + v_shipping_charge, 2));
  v_order_number := 'MD-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || UPPER(SUBSTRING(REPLACE(gen_random_uuid()::TEXT, '-', ''), 1, 6));

  INSERT INTO public.orders (
    order_number, customer_id, coupon_id, status, payment_status,
    subtotal, discount_amount, shipping_charge,
    cgst_amount, sgst_amount, igst_amount, total_amount,
    shipping_address_snapshot, billing_address_snapshot
  ) VALUES (
    v_order_number, v_customer_id, v_coupon_id, 'order_placed', 'pending',
    v_subtotal, v_discount, v_shipping_charge,
    v_cgst, v_sgst, v_igst, v_total_amount,
    COALESCE(p_shipping_address, '{}'::jsonb), COALESCE(p_shipping_address, '{}'::jsonb)
  )
  RETURNING id INTO v_order_id;

  -- Second pass: insert order_items snapshots & deduct stock
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_variant_id := (v_item->>'variant_id')::UUID;
    v_qty := (v_item->>'quantity')::INTEGER;

    SELECT
      pv.id, pv.sku, pv.variant_name, pv.selling_price,
      p.id AS product_id, p.name AS product_name, p.hsn_code, p.gst_rate
    INTO v_variant
    FROM public.product_variants pv
    JOIN public.products p ON p.id = pv.product_id
    WHERE pv.id = v_variant_id;

    v_line_total := ROUND(v_variant.selling_price * v_qty, 2);

    INSERT INTO public.order_items (
      order_id, product_id, variant_id,
      product_name_snapshot, variant_name_snapshot, sku_snapshot,
      hsn_code_snapshot, unit_price, gst_rate_snapshot, quantity, line_total
    ) VALUES (
      v_order_id, v_variant.product_id, v_variant.id,
      v_variant.product_name, v_variant.variant_name, v_variant.sku,
      v_variant.hsn_code, v_variant.selling_price, COALESCE(v_variant.gst_rate, 18.00), v_qty, v_line_total
    );

    PERFORM public.adjust_variant_stock(
      v_variant.id,
      -v_qty,
      'order_deduction',
      v_order_number,
      'Customer order placed',
      NULL,
      auth.uid()
    );
  END LOOP;

  INSERT INTO public.order_status_history (order_id, old_status, new_status, comment, changed_by)
  VALUES (v_order_id, NULL, 'order_placed', 'Order placed by customer', auth.uid());

  INSERT INTO public.notifications (type, title, message, entity_type, entity_id)
  VALUES (
    'new_order',
    'New Order ' || v_order_number,
    v_name || ' placed an order worth ₹' || v_total_amount::TEXT,
    'order',
    v_order_id::TEXT
  );

  RETURN jsonb_build_object(
    'id', v_order_id,
    'order_number', v_order_number,
    'subtotal', v_subtotal,
    'discount_amount', v_discount,
    'shipping_charge', v_shipping_charge,
    'cgst_amount', v_cgst,
    'sgst_amount', v_sgst,
    'igst_amount', v_igst,
    'total_amount', v_total_amount,
    'status', 'order_placed',
    'payment_status', 'pending'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.track_order_by_number(
  p_order_number TEXT,
  p_email TEXT
)
RETURNS JSONB AS $$
DECLARE
  v_order RECORD;
  v_items JSONB;
  v_history JSONB;
BEGIN
  SELECT o.*
  INTO v_order
  FROM public.orders o
  JOIN public.customers c ON c.id = o.customer_id
  WHERE LOWER(TRIM(o.order_number)) = LOWER(TRIM(COALESCE(p_order_number, '')))
    AND LOWER(TRIM(c.email)) = LOWER(TRIM(COALESCE(p_email, '')))
  LIMIT 1;

  IF v_order.id IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT COALESCE(jsonb_agg(to_jsonb(oi)), '[]'::jsonb)
  INTO v_items
  FROM public.order_items oi
  WHERE oi.order_id = v_order.id;

  SELECT COALESCE(jsonb_agg(to_jsonb(osh) ORDER BY osh.created_at ASC), '[]'::jsonb)
  INTO v_history
  FROM public.order_status_history osh
  WHERE osh.order_id = v_order.id;

  RETURN jsonb_build_object(
    'id', v_order.id,
    'order_number', v_order.order_number,
    'status', v_order.status,
    'payment_status', v_order.payment_status,
    'subtotal', v_order.subtotal,
    'discount_amount', v_order.discount_amount,
    'shipping_charge', v_order.shipping_charge,
    'total_amount', v_order.total_amount,
    'courier_partner', v_order.courier_partner,
    'tracking_number', v_order.tracking_number,
    'tracking_url', v_order.tracking_url,
    'created_at', v_order.created_at,
    'items', v_items,
    'history', v_history
  );
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.place_customer_order(TEXT, TEXT, TEXT, TEXT, JSONB, JSONB, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.track_order_by_number(TEXT, TEXT) TO anon, authenticated;

-- Refresh PostgREST schema cache immediately
NOTIFY pgrst, 'reload schema';
