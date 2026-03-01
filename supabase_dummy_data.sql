-- 1. Create Users Table
CREATE TABLE IF NOT EXISTS public.users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    role TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Active',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Create Products Table (Inventory)
CREATE TABLE IF NOT EXISTS public.products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    sku TEXT UNIQUE,
    purchase_price NUMERIC DEFAULT 0,
    sale_price NUMERIC DEFAULT 0,
    stock INTEGER DEFAULT 0,
    status TEXT DEFAULT 'In Stock',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Create Expenses Table
CREATE TABLE IF NOT EXISTS public.expenses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    amount NUMERIC DEFAULT 0,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Create Loans Table
CREATE TABLE IF NOT EXISTS public.loans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type TEXT NOT NULL, -- 'Borrowed' or 'Given'
    party_name TEXT NOT NULL,
    total_amount NUMERIC NOT NULL,
    paid_amount NUMERIC DEFAULT 0,
    due_date DATE,
    status TEXT DEFAULT 'Active',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. Create Sales Table
CREATE TABLE IF NOT EXISTS public.sales (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_name TEXT,
    total_amount NUMERIC NOT NULL,
    paid_amount NUMERIC DEFAULT 0,
    status TEXT DEFAULT 'Paid',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable Row Level Security (RLS) but set policies to allow all for now
-- Note: In a production app, you would restrict this using auth.uid()
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow anon all users" ON public.users FOR ALL USING (true);

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow anon all products" ON public.products FOR ALL USING (true);

ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow anon all expenses" ON public.expenses FOR ALL USING (true);

ALTER TABLE public.loans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow anon all loans" ON public.loans FOR ALL USING (true);

ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow anon all sales" ON public.sales FOR ALL USING (true);

-- =========================================================================
-- ABOVE THIS LINE: Creates the Tables
-- BELOW THIS LINE: Inserts the Dummy Data
-- =========================================================================

-- 1. Insert Dummy Users
INSERT INTO public.users (id, name, email, role, status)
VALUES 
    (gen_random_uuid(), 'Admin User', 'admin@biz.com', 'Super Admin', 'Active'),
    (gen_random_uuid(), 'Hassan Ali', 'hassan.sales@biz.com', 'Sales Manager', 'Active'),
    (gen_random_uuid(), 'Usman Ghani', 'usman.inv@biz.com', 'Inventory Staff', 'Inactive')
ON CONFLICT (email) DO NOTHING;

-- 2. Insert Dummy Products
INSERT INTO public.products (id, name, category, sku, purchase_price, sale_price, stock, status)
VALUES
    (gen_random_uuid(), 'Wireless Mouse', 'Electronics', 'MS-001', 3000, 4500, 4, 'Low Stock'),
    (gen_random_uuid(), 'Mechanical Keyboard', 'Electronics', 'KB-002', 8000, 12000, 2, 'Low Stock'),
    (gen_random_uuid(), 'Office Chair', 'Furniture', 'CH-045', 15000, 25000, 15, 'In Stock'),
    (gen_random_uuid(), 'USB-C Cable', 'Accessories', 'CB-099', 500, 1000, 5, 'Low Stock')
ON CONFLICT (sku) DO NOTHING;

-- 3. Insert Dummy Expenses
INSERT INTO public.expenses (id, title, category, amount, date, notes)
VALUES
    (gen_random_uuid(), 'Office Rent', 'Rent', 45000, CURRENT_DATE, 'Monthly rent for Liberty market office'),
    (gen_random_uuid(), 'Electricity Bill', 'Utilities', 15000, CURRENT_DATE - INTERVAL '2 days', 'LEPCO Bill for Feb'),
    (gen_random_uuid(), 'Printer Ink', 'Office Supplies', 5000, CURRENT_DATE - INTERVAL '5 days', 'HP Black Ink cartridge');

-- 4. Insert Dummy Loans
INSERT INTO public.loans (id, type, party_name, total_amount, paid_amount, due_date, status)
VALUES
    (gen_random_uuid(), 'Borrowed', 'Ali Traders', 500000, 150000, CURRENT_DATE + INTERVAL '30 days', 'Active'),
    (gen_random_uuid(), 'Given', 'Employee Salary Advance', 50000, 10000, CURRENT_DATE + INTERVAL '15 days', 'Active');

-- 5. Insert Dummy Sales
INSERT INTO public.sales (id, customer_name, total_amount, paid_amount, status)
VALUES
    (gen_random_uuid(), 'Tech Solutions Ltd', 150000, 50000, 'Partial'),
    (gen_random_uuid(), 'Ali Raza', 12000, 0, 'Unpaid'),
    (gen_random_uuid(), 'Walk-in Customer', 24500, 24500, 'Paid');
