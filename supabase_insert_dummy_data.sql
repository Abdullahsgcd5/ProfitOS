-- ============================================================
-- BizManage — Full Setup SQL
-- Paste this ENTIRE script into Supabase SQL Editor and click Run.
-- It creates all tables and inserts dummy test data.
-- ============================================================

-- ─── 1. CREATE TABLES ─────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.users (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name       TEXT NOT NULL,
    email      TEXT UNIQUE NOT NULL,
    role       TEXT NOT NULL DEFAULT 'Staff',
    status     TEXT NOT NULL DEFAULT 'Active',
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.products (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name           TEXT NOT NULL,
    category       TEXT NOT NULL,
    sku            TEXT UNIQUE,
    purchase_price NUMERIC DEFAULT 0,
    sale_price     NUMERIC DEFAULT 0,
    stock          INTEGER DEFAULT 0,
    status         TEXT DEFAULT 'In Stock',
    image_url      TEXT DEFAULT '',
    created_at     TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.expenses (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title      TEXT NOT NULL,
    category   TEXT NOT NULL,
    amount     NUMERIC DEFAULT 0,
    date       DATE NOT NULL DEFAULT CURRENT_DATE,
    notes      TEXT,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.loans (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type         TEXT NOT NULL,     -- 'Borrowed' or 'Given'
    party_name   TEXT NOT NULL,
    total_amount NUMERIC NOT NULL,
    paid_amount  NUMERIC DEFAULT 0,
    due_date     DATE,
    status       TEXT DEFAULT 'Active',
    notes        TEXT,
    created_at   TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.sales (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_name TEXT,
    total_amount  NUMERIC NOT NULL,
    paid_amount   NUMERIC DEFAULT 0,
    payment_method TEXT DEFAULT 'Cash',
    items         TEXT,              -- JSON string of cart items
    status        TEXT DEFAULT 'Paid',
    created_at    TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- ─── 2. ROW LEVEL SECURITY (open policies for development) ────────────────────

ALTER TABLE public.users    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loans    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales    ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='users'    AND policyname='Allow all users')    THEN CREATE POLICY "Allow all users"    ON public.users    FOR ALL USING (true); END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='products'  AND policyname='Allow all products')  THEN CREATE POLICY "Allow all products"  ON public.products  FOR ALL USING (true); END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='expenses'  AND policyname='Allow all expenses')  THEN CREATE POLICY "Allow all expenses"  ON public.expenses  FOR ALL USING (true); END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='loans'     AND policyname='Allow all loans')     THEN CREATE POLICY "Allow all loans"     ON public.loans     FOR ALL USING (true); END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='sales'     AND policyname='Allow all sales')     THEN CREATE POLICY "Allow all sales"     ON public.sales     FOR ALL USING (true); END IF;
END $$;

-- ─── 3. INSERT DUMMY DATA ─────────────────────────────────────────────────────

-- Users
INSERT INTO public.users (name, email, role, status) VALUES
    ('Muhammad Abdullah', 'muhammadabdullah44388@gmail.com', 'Admin',           'Active'),
    ('Hassan Ali',        'hassan@biz.com',                  'Sales Manager',   'Active'),
    ('Usman Ghani',       'usman@biz.com',                   'Inventory Staff', 'Active'),
    ('Sara Malik',        'sara@biz.com',                    'Accountant',      'Active'),
    ('Kamran Butt',       'kamran@biz.com',                  'Delivery Staff',  'Inactive')
ON CONFLICT (email) DO NOTHING;

-- Products
INSERT INTO public.products (name, category, sku, purchase_price, sale_price, stock, status) VALUES
    ('Wireless Mouse',      'Electronics', 'MS-001', 3000,  4500,  4,  'Low Stock'),
    ('Mechanical Keyboard', 'Electronics', 'KB-002', 8000,  12000, 2,  'Low Stock'),
    ('Office Chair',        'Furniture',   'CH-045', 15000, 25000, 15, 'In Stock'),
    ('USB-C Cable',         'Accessories', 'CB-099', 500,   1000,  5,  'Low Stock'),
    ('Monitor 24"',         'Electronics', 'MN-024', 35000, 55000, 8,  'In Stock'),
    ('Standing Desk',       'Furniture',   'SD-001', 30000, 48000, 3,  'In Stock'),
    ('Webcam HD 1080p',     'Electronics', 'WC-001', 6000,  9500,  6,  'In Stock'),
    ('HDMI Cable 2m',       'Accessories', 'HC-002', 800,   1500,  20, 'In Stock')
ON CONFLICT (sku) DO NOTHING;

-- Expenses
INSERT INTO public.expenses (title, category, amount, date, notes) VALUES
    ('Office Rent February',    'Rent',            45000, CURRENT_DATE - 28, 'Monthly rent — office'),
    ('Electricity Bill',        'Utilities',       12000, CURRENT_DATE - 20, 'LESCO bill for February'),
    ('Internet Bill',           'Utilities',        3500, CURRENT_DATE - 18, 'Fiber broadband monthly'),
    ('Staff Salaries February', 'Salaries',        85000, CURRENT_DATE - 15, 'Monthly salaries'),
    ('Facebook & Google Ads',   'Marketing',        8000, CURRENT_DATE - 10, 'February digital marketing'),
    ('Printer Ink Cartridges',  'Office Supplies',  3500, CURRENT_DATE - 7,  'HP ink refill'),
    ('Delivery Charges',        'Logistics',        5000, CURRENT_DATE - 4,  'TCS & Leopards courier'),
    ('Office Cleaning',         'Maintenance',      2000, CURRENT_DATE - 2,  'Monthly cleaning fee');

-- Loans
INSERT INTO public.loans (type, party_name, total_amount, paid_amount, due_date, status, notes) VALUES
    ('Borrowed', 'Bank of Punjab',          500000, 150000, CURRENT_DATE + 90, 'Active', 'Business expansion loan'),
    ('Borrowed', 'Meezan Bank Ltd',         200000,  80000, CURRENT_DATE + 60, 'Active', 'Equipment financing'),
    ('Given',    'Kamran Tariq',             25000,  10000, CURRENT_DATE + 15, 'Active', 'Personal loan'),
    ('Given',    'Employee Salary Advance',  15000,   5000, CURRENT_DATE + 10, 'Active', 'Advance salary');

-- Sales
INSERT INTO public.sales (customer_name, total_amount, paid_amount, payment_method, status) VALUES
    ('Ali Raza',           4500,   4500,  'Cash',          'Paid'),
    ('Ahmed Khan',         1000,   1000,  'Card',          'Paid'),
    ('Sara Malik',        25000,  25000,  'Bank Transfer', 'Paid'),
    ('Kamran Butt',        2400,   2400,  'Cash',          'Paid'),
    ('Fatima Sheikh',     13500,  13500,  'Card',          'Paid'),
    ('Usman Tariq',        5000,   5000,  'Cash',          'Paid'),
    ('Nadia Iqbal',       50000,  50000,  'Bank Transfer', 'Paid'),
    ('Bilal Hassan',       8400,   8400,  'Card',          'Paid'),
    ('Tech Solutions Ltd', 75000,  50000, 'Bank Transfer', 'Partial'),
    ('Walk-in Customer',  12000,  12000,  'Cash',          'Paid');
