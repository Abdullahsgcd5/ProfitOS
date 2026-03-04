-- Migration: Phase 21 - Loyalty & Store Credit System

-- 1. Update Customers Table
ALTER TABLE public.customers 
ADD COLUMN IF NOT EXISTS loyalty_points NUMERIC(15, 2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS store_credit NUMERIC(15, 2) DEFAULT 0;

-- 2. Create Loyalty Transactions Table
CREATE TABLE IF NOT EXISTS public.loyalty_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
    type TEXT NOT NULL, -- Earned, Redeemed, Adjusted
    points NUMERIC(15, 2) NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Create Store Credit Transactions Table (for better auditing)
CREATE TABLE IF NOT EXISTS public.credit_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
    type TEXT NOT NULL, -- Added, Used, Adjusted
    amount NUMERIC(15, 2) NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 4. Enable RLS
ALTER TABLE public.loyalty_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_transactions ENABLE ROW LEVEL SECURITY;

-- 5. Create RLS Policies
CREATE POLICY "Loyalty trans isolated by business_id" ON public.loyalty_transactions
    FOR ALL USING (business_id = (SELECT business_id FROM public.users WHERE id = auth.uid()));

CREATE POLICY "Credit trans isolated by business_id" ON public.credit_transactions
    FOR ALL USING (business_id = (SELECT business_id FROM public.users WHERE id = auth.uid()));

-- 6. Add Indexes
CREATE INDEX IF NOT EXISTS idx_loyalty_customer ON public.loyalty_transactions(customer_id);
CREATE INDEX IF NOT EXISTS idx_credit_customer ON public.credit_transactions(customer_id);
