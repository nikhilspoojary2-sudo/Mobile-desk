-- ============================================================================
-- MOBILEDESK — PHASE 9: RAZORPAY PAYMENTS, REFUNDS, WEBHOOKS & GST INVOICING
-- Execute this script in the Supabase SQL Editor (after Phase 1, 2 & 3).
-- ============================================================================

-- 1. Extend existing tables
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS is_gst_inclusive BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS payment_method TEXT,
  ADD COLUMN IF NOT EXISTS paid_at TIMESTAMPTZ;

ALTER TABLE public.gst_settings
  ADD COLUMN IF NOT EXISTS invoice_prefix TEXT NOT NULL DEFAULT 'MD-INV-',
  ADD COLUMN IF NOT EXISTS next_invoice_number INTEGER NOT NULL DEFAULT 1001,
  ADD COLUMN IF NOT EXISTS invoice_footer_notes TEXT DEFAULT 'Thank you for shopping with Mobiledesk. This is a computer-generated GST invoice.';

ALTER TABLE public.website_settings
  ADD COLUMN IF NOT EXISTS razorpay_key_id TEXT,
  ADD COLUMN IF NOT EXISTS razorpay_mode TEXT NOT NULL DEFAULT 'test' CHECK (razorpay_mode IN ('test', 'live')),
  ADD COLUMN IF NOT EXISTS cod_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS smtp_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS sender_email TEXT;

ALTER TABLE public.shipping_settings
  ADD COLUMN IF NOT EXISTS shipping_gst_rate NUMERIC(5,2) NOT NULL DEFAULT 18.00;

-- 2. Payments table
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
  gateway TEXT NOT NULL DEFAULT 'razorpay',
  razorpay_order_id TEXT UNIQUE,
  razorpay_payment_id TEXT UNIQUE,
  razorpay_signature TEXT,
  amount NUMERIC(12,2) NOT NULL CHECK (amount >= 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  method TEXT,
  status TEXT NOT NULL DEFAULT 'created' CHECK (status IN ('created', 'authorized', 'captured', 'failed', 'cancelled', 'refunded', 'partially_refunded')),
  error_code TEXT,
  error_description TEXT,
  items_snapshot JSONB NOT NULL DEFAULT '[]'::jsonb,
  raw_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payments_order ON public.payments(order_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payments_rp_order ON public.payments(razorpay_order_id);

DROP TRIGGER IF EXISTS trg_payments_updated_at ON public.payments;
CREATE TRIGGER trg_payments_updated_at
  BEFORE UPDATE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 3. Refunds table
CREATE TABLE IF NOT EXISTS public.refunds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id UUID NOT NULL REFERENCES public.payments(id) ON DELETE CASCADE,
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  razorpay_refund_id TEXT UNIQUE,
  amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  reason TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processed', 'failed')),
  initiated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  raw_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_refunds_order ON public.refunds(order_id, created_at DESC);

-- 4. Webhook event logs (idempotency)
CREATE TABLE IF NOT EXISTS public.webhook_event_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id TEXT UNIQUE NOT NULL,
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  processed BOOLEAN NOT NULL DEFAULT FALSE,
  error_message TEXT,
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  processed_at TIMESTAMPTZ
);

-- 5. Sequential GST Invoice Generator (idempotent)
CREATE OR REPLACE FUNCTION public.generate_gst_invoice(p_order_id UUID)
RETURNS public.gst_invoices AS $$
DECLARE
  v_existing public.gst_invoices;
  v_order public.orders;
  v_gst public.gst_settings;
  v_customer public.customers;
  v_items JSONB;
  v_inv_no TEXT;
  v_total_tax NUMERIC(12,2);
  v_created public.gst_invoices;
BEGIN
  SELECT * INTO v_existing FROM public.gst_invoices WHERE order_id = p_order_id;
  IF v_existing.id IS NOT NULL THEN
    RETURN v_existing;
  END IF;

  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id;
  IF v_order.id IS NULL THEN
    RAISE EXCEPTION 'Order not found';
  END IF;

  SELECT * INTO v_gst FROM public.gst_settings LIMIT 1 FOR UPDATE;
  SELECT * INTO v_customer FROM public.customers WHERE id = v_order.customer_id;

  SELECT COALESCE(jsonb_agg(to_jsonb(oi)), '[]'::jsonb)
  INTO v_items
  FROM public.order_items oi
  WHERE oi.order_id = p_order_id;

  v_inv_no := COALESCE(v_gst.invoice_prefix, 'MD-INV-') || LPAD(COALESCE(v_gst.next_invoice_number, 1001)::TEXT, 5, '0');
  UPDATE public.gst_settings SET next_invoice_number = COALESCE(next_invoice_number, 1001) + 1 WHERE id = v_gst.id;

  v_total_tax := COALESCE(v_order.cgst_amount, 0) + COALESCE(v_order.sgst_amount, 0) + COALESCE(v_order.igst_amount, 0);

  INSERT INTO public.gst_invoices (
    invoice_number, order_id, seller_snapshot, buyer_snapshot,
    tax_breakdown, subtotal, total_tax, total_amount
  ) VALUES (
    v_inv_no,
    p_order_id,
    jsonb_build_object(
      'legal_name', v_gst.legal_name,
      'trade_name', v_gst.trade_name,
      'gstin', v_gst.gstin,
      'state_name', v_gst.state_name,
      'state_code', v_gst.state_code,
      'registered_address', v_gst.registered_address,
      'footer_notes', v_gst.invoice_footer_notes
    ),
    jsonb_build_object(
      'full_name', COALESCE(v_order.shipping_address_snapshot->>'full_name', v_customer.full_name),
      'email', v_customer.email,
      'phone', COALESCE(v_order.shipping_address_snapshot->>'phone', v_customer.phone),
      'address', v_order.shipping_address_snapshot
    ),
    jsonb_build_object(
      'cgst_amount', v_order.cgst_amount,
      'sgst_amount', v_order.sgst_amount,
      'igst_amount', v_order.igst_amount,
      'discount_amount', v_order.discount_amount,
      'shipping_charge', v_order.shipping_charge,
      'items', v_items
    ),
    v_order.subtotal,
    v_total_tax,
    v_order.total_amount
  )
  RETURNING * INTO v_created;

  RETURN v_created;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 6. Update place_customer_order to support GST-inclusive & GST-exclusive products + shipping GST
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
  v_line_gst NUMERIC(12,2);
  v_exclusive_tax_add NUMERIC(12,2) := 0;
  v_total_gst NUMERIC(12,2) := 0;
  v_discount NUMERIC(12,2) := 0;
  v_coupon RECORD;
  v_coupon_id UUID := NULL;
  v_ship_settings RECORD;
  v_shipping_charge NUMERIC(12,2) := 0;
  v_shipping_gst NUMERIC(12,2) := 0;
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

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_variant_id := (v_item->>'variant_id')::UUID;
    v_qty := COALESCE((v_item->>'quantity')::INTEGER, 0);

    IF v_variant_id IS NULL OR v_qty <= 0 THEN
      RAISE EXCEPTION 'Invalid cart item or quantity.';
    END IF;

    SELECT
      pv.id, pv.sku, pv.variant_name, pv.selling_price, pv.stock_qty, pv.is_active AS variant_active,
      p.id AS product_id, p.name AS product_name, p.hsn_code, p.gst_rate, p.is_gst_inclusive, p.is_active AS product_active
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

    IF COALESCE(v_variant.is_gst_inclusive, TRUE) THEN
      v_line_gst := ROUND(v_line_total - (v_line_total / (1 + COALESCE(v_variant.gst_rate, 18.00) / 100.0)), 2);
    ELSE
      v_line_gst := ROUND(v_line_total * (COALESCE(v_variant.gst_rate, 18.00) / 100.0), 2);
      v_exclusive_tax_add := v_exclusive_tax_add + v_line_gst;
    END IF;

    v_total_gst := v_total_gst + v_line_gst;
  END LOOP;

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

  IF v_shipping_charge > 0 AND COALESCE(v_ship_settings.shipping_gst_rate, 18.00) > 0 THEN
    v_shipping_gst := ROUND(v_shipping_charge - (v_shipping_charge / (1 + COALESCE(v_ship_settings.shipping_gst_rate, 18.00) / 100.0)), 2);
    v_total_gst := v_total_gst + v_shipping_gst;
  END IF;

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

  v_total_amount := GREATEST(0, ROUND(v_subtotal + v_exclusive_tax_add - v_discount + v_shipping_charge, 2));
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
    'exclusive_tax_add', v_exclusive_tax_add,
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

-- 7. Strict RLS Policies
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.refunds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webhook_event_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Customers read own payments" ON public.payments;
CREATE POLICY "Customers read own payments"
  ON public.payments FOR SELECT
  USING (customer_id IN (SELECT id FROM public.customers WHERE profile_id = auth.uid()));

DROP POLICY IF EXISTS "Staff read payments" ON public.payments;
CREATE POLICY "Staff read payments"
  ON public.payments FOR SELECT
  USING (public.has_permission('orders.view') OR public.has_permission('orders.manage'));

DROP POLICY IF EXISTS "Staff read refunds" ON public.refunds;
CREATE POLICY "Staff read refunds"
  ON public.refunds FOR SELECT
  USING (public.has_permission('orders.view') OR public.has_permission('orders.manage'));

DROP POLICY IF EXISTS "Customers read own gst_invoices" ON public.gst_invoices;
CREATE POLICY "Customers read own gst_invoices"
  ON public.gst_invoices FOR SELECT
  USING (order_id IN (
    SELECT o.id FROM public.orders o
    JOIN public.customers c ON c.id = o.customer_id
    WHERE c.profile_id = auth.uid()
  ));

DROP POLICY IF EXISTS "Admins read webhook_event_logs" ON public.webhook_event_logs;
CREATE POLICY "Admins read webhook_event_logs"
  ON public.webhook_event_logs FOR SELECT
  USING (public.has_role(ARRAY['super_admin', 'admin']::staff_role_enum[]));

NOTIFY pgrst, 'reload schema';
