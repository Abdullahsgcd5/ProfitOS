-- ============================================================
-- BizManage — Multi-Tenant SaaS Full Setup SQL
-- IMPORTANT: This will DROP existing tables and recreate them.
-- ALL EXISTING DATA WILL BE LOST.
-- ============================================================

-- ─── 0. DROP EXISTING TABLES (Caution) ─────────────────────────────────────────
DROP TABLE IF EXISTS public.sales CASCADE;
DROP TABLE IF EXISTS public.loans CASCADE;
DROP TABLE IF EXISTS public.expenses CASCADE;
DROP TABLE IF EXISTS public.products CASCADE;
DROP TABLE IF EXISTS public.users CASCADE;
DROP TABLE IF EXISTS public.businesses CASCADE;



-- ─── 1. CREATE TABLES ─────────────────────────────────────────────────────────

-- Businesses Table (The Core Tenant Entity)
CREATE TABLE IF NOT EXISTS public.businesses (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name              TEXT NOT NULL,
    slug              TEXT UNIQUE,
    subscription_tier TEXT DEFAULT 'Free',
    created_at        TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Users Table (Updated with business_id and new roles)
CREATE TABLE IF NOT EXISTS public.users (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id   UUID REFERENCES public.businesses(id) ON DELETE CASCADE,
    full_name     TEXT NOT NULL,
    email         TEXT UNIQUE NOT NULL,
    role          TEXT NOT NULL DEFAULT 'staff', -- 'owner', 'admin', 'staff'
    status        TEXT NOT NULL DEFAULT 'active',
    language      TEXT DEFAULT 'en',
    currency      TEXT DEFAULT 'PKR',
    last_login    TIMESTAMPTZ,
    created_at    TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Products Table
CREATE TABLE IF NOT EXISTS public.products (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id    UUID REFERENCES public.businesses(id) ON DELETE CASCADE NOT NULL,
    name           TEXT NOT NULL,
    category       TEXT NOT NULL,
    sku            TEXT,
    purchase_price NUMERIC DEFAULT 0,
    sale_price     NUMERIC DEFAULT 0,
    stock          INTEGER DEFAULT 0,
    status         TEXT DEFAULT 'In Stock',
    image_url      TEXT DEFAULT '',
    created_at     TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Expenses Table
CREATE TABLE IF NOT EXISTS public.expenses (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID REFERENCES public.businesses(id) ON DELETE CASCADE NOT NULL,
    title       TEXT NOT NULL,
    category    TEXT NOT NULL,
    amount      NUMERIC DEFAULT 0,
    date        DATE NOT NULL DEFAULT CURRENT_DATE,
    notes       TEXT,
    created_at  TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Loans Table
CREATE TABLE IF NOT EXISTS public.loans (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id  UUID REFERENCES public.businesses(id) ON DELETE CASCADE NOT NULL,
    type         TEXT NOT NULL,     -- 'Borrowed' or 'Given'
    party_name   TEXT NOT NULL,
    total_amount NUMERIC NOT NULL,
    paid_amount  NUMERIC DEFAULT 0,
    due_date     DATE,
    status       TEXT DEFAULT 'Active',
    notes        TEXT,
    created_at   TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Sales Table
CREATE TABLE IF NOT EXISTS public.sales (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id    UUID REFERENCES public.businesses(id) ON DELETE CASCADE NOT NULL,
    customer_name  TEXT,
    total_amount   NUMERIC NOT NULL,
    paid_amount    NUMERIC DEFAULT 0,
    payment_method TEXT DEFAULT 'Cash',
    items          TEXT,              -- JSON string of cart items
    status         TEXT DEFAULT 'Paid',
    created_at     TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- ─── 2. ROW LEVEL SECURITY (Multi-Tenant Isolation) ───────────────────────────

ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;
-- We do NOT enable RLS on public.users to avoid infinite recursion when querying business_id for the current user.
ALTER TABLE public.products   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loans      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales      ENABLE ROW LEVEL SECURITY;

-- Helper Function to avoid infinite recursion on public.users
CREATE OR REPLACE FUNCTION public.get_auth_business_id()
RETURNS UUID AS $$
  SELECT business_id FROM public.users WHERE email = auth.jwt()->>'email' LIMIT 1;
$$ LANGUAGE sql SECURITY DEFINER SET search_path = public;

-- Security Policies
-- Users can read their own business details
CREATE POLICY "Isolate businesses" ON public.businesses
FOR SELECT USING (id = get_auth_business_id());

-- Products isolation
CREATE POLICY "Isolate products" ON public.products
FOR ALL USING (business_id = get_auth_business_id());

-- Expenses isolation
CREATE POLICY "Isolate expenses" ON public.expenses
FOR ALL USING (business_id = get_auth_business_id());

-- Loans isolation
CREATE POLICY "Isolate loans" ON public.loans
FOR ALL USING (business_id = get_auth_business_id());

-- Sales isolation
CREATE POLICY "Isolate sales" ON public.sales
FOR ALL USING (business_id = get_auth_business_id());

-- Note: In a real production environment with Supabase Auth syncing perfectly,
-- you would use auth.uid() directly against a linked user_id.
-- Using email here via SECURITY DEFINER for robust dummy data testing and avoiding recursion.


-- ─── 3. INSERT DUMMY DATA FOR 2 TENANTS ───────────────────────────────────────

DO $$
DECLARE
    biz1_id UUID := gen_random_uuid();
    biz2_id UUID := gen_random_uuid();
BEGIN
    -- 1. Create two separate businesses
    INSERT INTO public.businesses (id, name, slug) VALUES 
        (biz1_id, 'Tech Solutions', 'tech-solutions'),
        (biz2_id, 'Global Traders', 'global-traders');

    -- 2. Create Users (Owners and Staff)
    -- Tech Solutions (business 1)
    INSERT INTO public.users (business_id, full_name, email, role) VALUES
        (biz1_id, 'Muhammad Abdullah', 'muhammadabdullah44388@gmail.com', 'owner'),
        (biz1_id, 'Hassan Ali (Staff)', 'hassan@biz.com', 'admin');

    -- Global Traders (business 2)
    INSERT INTO public.users (business_id, full_name, email, role) VALUES
        (biz2_id, 'Usman Global', 'usman@global.com', 'owner');

    -- 3. Products
    INSERT INTO public.products (business_id, name, category, purchase_price, sale_price, stock) VALUES
        (biz1_id, 'Wireless Mouse', 'Electronics', 3000, 4500, 10),
        (biz1_id, 'Mechanical Keyboard', 'Electronics', 8000, 12000, 5),
        (biz2_id, 'Cement Bag', 'Construction', 1000, 1250, 500);

    -- 4. Expenses
    INSERT INTO public.expenses (business_id, title, category, amount) VALUES
        (biz1_id, 'Tech Rent', 'Rent', 45000),
        (biz2_id, 'Warehouse Rent', 'Rent', 85000);

    -- 5. Sales
    INSERT INTO public.sales (business_id, customer_name, total_amount, paid_amount) VALUES
        (biz1_id, 'Ali Raza', 4500, 4500),
        (biz2_id, 'Construction Co', 125000, 100000);

END $$;
