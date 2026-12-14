-- SpareSync PostgreSQL / Supabase Schema
-- Run this in your Supabase SQL Editor before running seed.sql.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Organizations (factories, dealers, repair shops)
CREATE TABLE IF NOT EXISTS public.organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  name text NOT NULL,
  role text NOT NULL CHECK (role IN ('factory', 'dealer', 'repair_shop')),
  industrial_zone text NOT NULL,
  lat double precision NOT NULL,
  lng double precision NOT NULL,
  phone text NOT NULL,
  is_verified boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_organizations_owner_id ON public.organizations(owner_id);
CREATE INDEX IF NOT EXISTS idx_organizations_zone ON public.organizations(industrial_zone);

-- 2. Spare Parts (private internal quantities per organization)
CREATE TABLE IF NOT EXISTS public.spare_parts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  part_name text NOT NULL,
  part_number text NOT NULL,
  category text NOT NULL,
  aliases text[] NOT NULL DEFAULT '{}',
  quantity int NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  unit_price numeric(12, 2) NOT NULL DEFAULT 0 CHECK (unit_price >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_spare_parts_org_id ON public.spare_parts(org_id);
CREATE INDEX IF NOT EXISTS idx_spare_parts_category ON public.spare_parts(category);
CREATE INDEX IF NOT EXISTS idx_spare_parts_part_number ON public.spare_parts(part_number);

CREATE OR REPLACE FUNCTION public.touch_spare_parts_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_spare_parts_updated_at ON public.spare_parts;
CREATE TRIGGER trg_spare_parts_updated_at
  BEFORE UPDATE ON public.spare_parts
  FOR EACH ROW
  EXECUTE FUNCTION public.touch_spare_parts_updated_at();

-- 3. Urgent Requests (Line Down / Urgent Broadcasts)
CREATE TABLE IF NOT EXISTS public.urgent_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  part_query text NOT NULL,
  category text NOT NULL,
  qty_needed int NOT NULL DEFAULT 1 CHECK (qty_needed > 0),
  is_line_down boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'matched', 'fulfilled')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_urgent_requests_status_created ON public.urgent_requests(status, created_at DESC);

-- 4. Bills & Challans
CREATE TABLE IF NOT EXISTS public.bills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE RESTRICT,
  buyer_org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE RESTRICT,
  part_id uuid NOT NULL REFERENCES public.spare_parts(id) ON DELETE RESTRICT,
  qty_billed int NOT NULL CHECK (qty_billed > 0),
  total_amount numeric(12, 2) NOT NULL CHECK (total_amount >= 0),
  payment_mode text NOT NULL CHECK (payment_mode IN ('upi', 'challan', 'gateway')),
  status text NOT NULL DEFAULT 'issued' CHECK (status IN ('issued', 'paid', 'pending_pickup', 'completed', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_bills_seller_buyer ON public.bills(seller_org_id, buyer_org_id, created_at DESC);

-- 5. Public Availability View (exposes part info & boolean availability without leaking exact quantity)
CREATE OR REPLACE VIEW public.public_available_parts AS
SELECT
  sp.id,
  sp.org_id,
  o.name AS org_name,
  o.role AS org_role,
  o.industrial_zone,
  o.lat,
  o.lng,
  o.phone AS org_phone,
  o.is_verified,
  sp.part_name,
  sp.part_number,
  sp.category,
  sp.aliases,
  sp.unit_price,
  (sp.quantity > 0) AS is_available,
  sp.updated_at
FROM public.spare_parts sp
JOIN public.organizations o ON o.id = sp.org_id;

GRANT SELECT ON public.public_available_parts TO anon, authenticated;

-- 6. Atomic Transactional RPC: generate_bill_and_deduct_stock
CREATE OR REPLACE FUNCTION public.generate_bill_and_deduct_stock(
  p_seller_org_id uuid,
  p_buyer_org_id uuid,
  p_part_id uuid,
  p_qty_billed int,
  p_total_amount numeric,
  p_payment_mode text
)
RETURNS public.bills
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_part public.spare_parts%ROWTYPE;
  v_bill_status text;
  v_bill public.bills%ROWTYPE;
BEGIN
  IF p_qty_billed IS NULL OR p_qty_billed <= 0 THEN
    RAISE EXCEPTION 'Quantity billed must be greater than zero';
  END IF;

  IF p_total_amount IS NULL OR p_total_amount < 0 THEN
    RAISE EXCEPTION 'Total amount must be non-negative';
  END IF;

  IF p_payment_mode NOT IN ('upi', 'challan', 'gateway') THEN
    RAISE EXCEPTION 'Invalid payment mode: %', p_payment_mode;
  END IF;

  IF p_seller_org_id = p_buyer_org_id THEN
    RAISE EXCEPTION 'Buyer and seller organizations must be different';
  END IF;

  -- Lock the spare_parts row inside the transaction to prevent race conditions
  SELECT *
  INTO v_part
  FROM public.spare_parts
  WHERE id = p_part_id
    AND org_id = p_seller_org_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Spare part not found for seller organization';
  END IF;

  IF v_part.quantity < p_qty_billed THEN
    RAISE EXCEPTION 'Insufficient stock available for this reservation';
  END IF;

  UPDATE public.spare_parts
  SET quantity = quantity - p_qty_billed,
      updated_at = now()
  WHERE id = v_part.id;

  v_bill_status := CASE
    WHEN p_payment_mode IN ('upi', 'gateway') THEN 'paid'
    ELSE 'pending_pickup'
  END;

  INSERT INTO public.bills (
    seller_org_id,
    buyer_org_id,
    part_id,
    qty_billed,
    total_amount,
    payment_mode,
    status
  )
  VALUES (
    p_seller_org_id,
    p_buyer_org_id,
    p_part_id,
    p_qty_billed,
    ROUND(p_total_amount, 2),
    p_payment_mode,
    v_bill_status
  )
  RETURNING * INTO v_bill;

  RETURN v_bill;
END;
$$;

GRANT EXECUTE ON FUNCTION public.generate_bill_and_deduct_stock(uuid, uuid, uuid, int, numeric, text) TO authenticated;

-- 7. Row Level Security (RLS)
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.spare_parts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.urgent_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bills ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "organizations_select_all" ON public.organizations;
CREATE POLICY "organizations_select_all"
  ON public.organizations FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "organizations_insert_own" ON public.organizations;
CREATE POLICY "organizations_insert_own"
  ON public.organizations FOR INSERT
  TO authenticated
  WITH CHECK (owner_id = auth.uid());

DROP POLICY IF EXISTS "organizations_update_own" ON public.organizations;
CREATE POLICY "organizations_update_own"
  ON public.organizations FOR UPDATE
  TO authenticated
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

DROP POLICY IF EXISTS "spare_parts_owner_all" ON public.spare_parts;
CREATE POLICY "spare_parts_owner_all"
  ON public.spare_parts FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.organizations o
      WHERE o.id = spare_parts.org_id AND o.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.organizations o
      WHERE o.id = spare_parts.org_id AND o.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "urgent_requests_select_all" ON public.urgent_requests;
CREATE POLICY "urgent_requests_select_all"
  ON public.urgent_requests FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "urgent_requests_insert_auth" ON public.urgent_requests;
CREATE POLICY "urgent_requests_insert_auth"
  ON public.urgent_requests FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.organizations o
      WHERE o.id = urgent_requests.requester_org_id AND o.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "urgent_requests_update_auth" ON public.urgent_requests;
CREATE POLICY "urgent_requests_update_auth"
  ON public.urgent_requests FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "bills_select_participants" ON public.bills;
CREATE POLICY "bills_select_participants"
  ON public.bills FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.organizations o
      WHERE (o.id = bills.buyer_org_id OR o.id = bills.seller_org_id)
        AND o.owner_id = auth.uid()
    )
  );

-- Enable Supabase Realtime on urgent_requests
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'urgent_requests'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.urgent_requests;
  END IF;
END $$;
