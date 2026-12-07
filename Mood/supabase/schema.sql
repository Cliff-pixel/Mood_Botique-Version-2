-- ============================================================================
-- MOOD BOUTIQUE — Supabase PostgreSQL Schema, Storage Bucket & RLS Security
-- Run this entire script once in your Supabase Dashboard -> SQL Editor.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. AUTHORIZED STORE OWNERS TABLE (No public registration allowed)
CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

-- Allow an authenticated user to verify only their own admin row
DROP POLICY IF EXISTS "Admin users can view own record" ON public.admin_users;
CREATE POLICY "Admin users can view own record"
  ON public.admin_users
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Helper function used across RLS policies
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()
  );
$$;

-- 2. PRODUCTS TABLE
CREATE TABLE IF NOT EXISTS public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL CHECK (char_length(trim(name)) >= 2),
  description text NOT NULL DEFAULT '',
  price_kes integer NOT NULL CHECK (price_kes > 0),
  category text NOT NULL CHECK (category IN ('Streetwear', 'Tops', 'Bottoms', 'Dresses', 'Shoes', 'Accessories')),
  sizes text[] NOT NULL DEFAULT ARRAY['M', 'L'],
  colors text[] NOT NULL DEFAULT ARRAY['Black'],
  stock_qty integer NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
  is_published boolean NOT NULL DEFAULT true,
  is_featured boolean NOT NULL DEFAULT false,
  is_new_arrival boolean NOT NULL DEFAULT false,
  is_best_seller boolean NOT NULL DEFAULT false,
  popularity_score integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_products_published ON public.products (is_published, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products (category);

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view published products" ON public.products;
CREATE POLICY "Public can view published products"
  ON public.products
  FOR SELECT
  TO anon, authenticated
  USING (is_published = true OR public.is_admin());

DROP POLICY IF EXISTS "Only store owner can insert products" ON public.products;
CREATE POLICY "Only store owner can insert products"
  ON public.products
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Only store owner can update products" ON public.products;
CREATE POLICY "Only store owner can update products"
  ON public.products
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Only store owner can delete products" ON public.products;
CREATE POLICY "Only store owner can delete products"
  ON public.products
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 3. PRODUCT IMAGES TABLE
CREATE TABLE IF NOT EXISTS public.product_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  storage_path text NOT NULL,
  url text NOT NULL,
  alt text NOT NULL DEFAULT '',
  is_primary boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_product_images_product ON public.product_images (product_id, is_primary DESC, sort_order ASC);

ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view images of published products" ON public.product_images;
CREATE POLICY "Public can view images of published products"
  ON public.product_images
  FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_id AND (p.is_published = true OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS "Only store owner can insert product images" ON public.product_images;
CREATE POLICY "Only store owner can insert product images"
  ON public.product_images
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Only store owner can update product images" ON public.product_images;
CREATE POLICY "Only store owner can update product images"
  ON public.product_images
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Only store owner can delete product images" ON public.product_images;
CREATE POLICY "Only store owner can delete product images"
  ON public.product_images
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 4. ORDERS & ORDER ITEMS TABLES (Customer PII protected — store owner read/manage only)
CREATE TABLE IF NOT EXISTS public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text NOT NULL UNIQUE,
  customer_name text NOT NULL CHECK (char_length(trim(customer_name)) >= 2),
  customer_phone text NOT NULL CHECK (char_length(regexp_replace(customer_phone, '\D', '', 'g')) >= 9),
  customer_email text,
  delivery_location text NOT NULL CHECK (char_length(trim(delivery_location)) >= 3),
  delivery_notes text,
  payment_method text NOT NULL CHECK (payment_method IN ('whatsapp', 'mpesa_stk', 'pay_on_delivery')),
  status text NOT NULL CHECK (status IN (
    'pending_whatsapp',
    'awaiting_mpesa',
    'pending_delivery_payment',
    'paid',
    'processing',
    'dispatched',
    'fulfilled',
    'cancelled'
  )),
  subtotal_kes integer NOT NULL CHECK (subtotal_kes >= 0),
  delivery_fee_kes integer NOT NULL CHECK (delivery_fee_kes >= 0),
  total_kes integer NOT NULL CHECK (total_kes >= 0),
  whatsapp_message text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_orders_created ON public.orders (created_at DESC);

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Only store owner can view orders" ON public.orders;
CREATE POLICY "Only store owner can view orders"
  ON public.orders
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "Only store owner can update orders" ON public.orders;
CREATE POLICY "Only store owner can update orders"
  ON public.orders
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Only store owner can delete orders" ON public.orders;
CREATE POLICY "Only store owner can delete orders"
  ON public.orders
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

CREATE TABLE IF NOT EXISTS public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  product_name text NOT NULL,
  product_slug text NOT NULL,
  image_url text NOT NULL DEFAULT '',
  size text NOT NULL,
  color text NOT NULL,
  quantity integer NOT NULL CHECK (quantity > 0),
  unit_price_kes integer NOT NULL CHECK (unit_price_kes >= 0),
  line_total_kes integer NOT NULL CHECK (line_total_kes >= 0)
);

ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Only store owner can view order items" ON public.order_items;
CREATE POLICY "Only store owner can view order items"
  ON public.order_items
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

-- 5. ATOMIC ORDER PLACEMENT RPC (Server-validated prices, stock check & decrement)
CREATE OR REPLACE FUNCTION public.place_mood_order(
  p_customer_name text,
  p_customer_phone text,
  p_customer_email text,
  p_delivery_location text,
  p_delivery_notes text,
  p_payment_method text,
  p_items jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order_id uuid := gen_random_uuid();
  v_order_number text;
  v_status text;
  v_subtotal integer := 0;
  v_delivery_fee integer := 350;
  v_total integer := 0;
  v_item jsonb;
  v_prod record;
  v_qty integer;
  v_size text;
  v_color text;
  v_line_total integer;
  v_primary_img text;
  v_wa_lines text := '';
  v_wa_message text;
  v_idx integer := 0;
BEGIN
  IF char_length(trim(coalesce(p_customer_name, ''))) < 2 THEN
    RAISE EXCEPTION 'Please provide your full name.';
  END IF;
  IF char_length(regexp_replace(coalesce(p_customer_phone, ''), '\D', '', 'g')) < 9 THEN
    RAISE EXCEPTION 'Please provide a valid phone number.';
  END IF;
  IF char_length(trim(coalesce(p_delivery_location, ''))) < 3 THEN
    RAISE EXCEPTION 'Please provide a delivery location.';
  END IF;
  IF p_payment_method NOT IN ('whatsapp', 'mpesa_stk', 'pay_on_delivery') THEN
    RAISE EXCEPTION 'Invalid payment method.';
  END IF;
  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Your shopping bag is empty.';
  END IF;

  v_order_number := 'MB-' || to_char(now() AT TIME ZONE 'UTC', 'YYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  v_status := CASE
    WHEN p_payment_method = 'mpesa_stk' THEN 'awaiting_mpesa'
    WHEN p_payment_method = 'pay_on_delivery' THEN 'pending_delivery_payment'
    ELSE 'pending_whatsapp'
  END;

  INSERT INTO public.orders (
    id, order_number, customer_name, customer_phone, customer_email,
    delivery_location, delivery_notes, payment_method, status,
    subtotal_kes, delivery_fee_kes, total_kes, whatsapp_message
  ) VALUES (
    v_order_id, v_order_number, trim(p_customer_name), trim(p_customer_phone), nullif(trim(coalesce(p_customer_email, '')), ''),
    trim(p_delivery_location), nullif(trim(coalesce(p_delivery_notes, '')), ''), p_payment_method, v_status,
    0, v_delivery_fee, 0, ''
  );

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_idx := v_idx + 1;
    v_qty := coalesce((v_item->>'quantity')::integer, 0);
    IF v_qty < 1 OR v_qty > 25 THEN
      RAISE EXCEPTION 'Invalid item quantity requested.';
    END IF;

    SELECT * INTO v_prod
    FROM public.products
    WHERE id = (v_item->>'product_id')::uuid AND is_published = true
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'One or more selected pieces are unavailable.';
    END IF;

    IF v_prod.stock_qty < v_qty THEN
      RAISE EXCEPTION 'Insufficient stock for % (% left).', v_prod.name, v_prod.stock_qty;
    END IF;

    v_size := coalesce(nullif(trim(v_item->>'size'), ''), v_prod.sizes[1], 'One Size');
    v_color := coalesce(nullif(trim(v_item->>'color'), ''), v_prod.colors[1], 'Standard');
    v_line_total := v_prod.price_kes * v_qty;
    v_subtotal := v_subtotal + v_line_total;

    SELECT url INTO v_primary_img
    FROM public.product_images
    WHERE product_id = v_prod.id
    ORDER BY is_primary DESC, sort_order ASC
    LIMIT 1;

    UPDATE public.products
    SET stock_qty = stock_qty - v_qty,
        popularity_score = popularity_score + v_qty,
        updated_at = now()
    WHERE id = v_prod.id;

    INSERT INTO public.order_items (
      order_id, product_id, product_name, product_slug, image_url,
      size, color, quantity, unit_price_kes, line_total_kes
    ) VALUES (
      v_order_id, v_prod.id, v_prod.name, v_prod.slug, coalesce(v_primary_img, ''),
      v_size, v_color, v_qty, v_prod.price_kes, v_line_total
    );

    v_wa_lines := v_wa_lines || format(
      E'%s. %s | Size: %s | Colour: %s | Qty: %s | KES %s\n',
      v_idx, v_prod.name, v_size, v_color, v_qty, to_char(v_line_total, 'FM999,999,990')
    );
  END LOOP;

  v_total := v_subtotal + v_delivery_fee;

  v_wa_message := format(
    E'MOOD BOUTIQUE — NEW ORDER (%s)\n\nItems:\n%s\nSubtotal: KES %s\nDelivery: KES %s\nTotal: KES %s\n\nCustomer: %s\nPhone: %s\nDelivery Location: %s',
    v_order_number,
    v_wa_lines,
    to_char(v_subtotal, 'FM999,999,990'),
    to_char(v_delivery_fee, 'FM999,999,990'),
    to_char(v_total, 'FM999,999,990'),
    trim(p_customer_name),
    trim(p_customer_phone),
    trim(p_delivery_location)
  );

  IF nullif(trim(coalesce(p_delivery_notes, '')), '') IS NOT NULL THEN
    v_wa_message := v_wa_message || format(E'\nNotes: %s', trim(p_delivery_notes));
  END IF;

  v_wa_message := v_wa_message || E'\n\nPlease confirm availability and payment instructions.';

  UPDATE public.orders
  SET subtotal_kes = v_subtotal,
      total_kes = v_total,
      whatsapp_message = v_wa_message,
      updated_at = now()
  WHERE id = v_order_id;

  RETURN jsonb_build_object(
    'id', v_order_id,
    'order_number', v_order_number,
    'status', v_status,
    'subtotal_kes', v_subtotal,
    'delivery_fee_kes', v_delivery_fee,
    'total_kes', v_total,
    'whatsapp_message', v_wa_message,
    'created_at', now()
  );
END;
$$;

REVOKE ALL ON FUNCTION public.place_mood_order(text, text, text, text, text, text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.place_mood_order(text, text, text, text, text, text, jsonb) TO anon, authenticated;

-- 6. SUPABASE STORAGE BUCKET FOR PRODUCT PHOTOGRAPHS
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-images',
  'product-images',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public can view product images in storage" ON storage.objects;
CREATE POLICY "Public can view product images in storage"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Only store owner can upload product images" ON storage.objects;
CREATE POLICY "Only store owner can upload product images"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'product-images' AND public.is_admin());

DROP POLICY IF EXISTS "Only store owner can update product images" ON storage.objects;
CREATE POLICY "Only store owner can update product images"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (bucket_id = 'product-images' AND public.is_admin())
  WITH CHECK (bucket_id = 'product-images' AND public.is_admin());

DROP POLICY IF EXISTS "Only store owner can delete product images" ON storage.objects;
CREATE POLICY "Only store owner can delete product images"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (bucket_id = 'product-images' AND public.is_admin());

-- 7. ENABLE SUPABASE REALTIME FOR STOREFRONT LIVE UPDATES
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'products'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.products;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'product_images'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.product_images;
  END IF;
END $$;
