-- Migration: Add Subscription & Billing Fields
-- Tracking business subscription statuses and next billing dates.

-- 1. Add new columns to businesses table
ALTER TABLE public.businesses 
ADD COLUMN IF NOT EXISTS subscription_status TEXT DEFAULT 'active',
ADD COLUMN IF NOT EXISTS next_billing_date DATE DEFAULT (CURRENT_DATE + INTERVAL '1 month'),
ADD COLUMN IF NOT EXISTS billing_email TEXT,
ADD COLUMN IF NOT EXISTS stripe_customer_id TEXT;

-- 2. Create Billing History / Invoices Table (Optional, for now we simulate or store logs)
CREATE TABLE IF NOT EXISTS public.invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID REFERENCES public.businesses(id) ON DELETE CASCADE NOT NULL,
    amount NUMERIC NOT NULL,
    status TEXT DEFAULT 'Paid', -- 'Paid', 'Pending', 'Failed'
    plan_name TEXT NOT NULL,
    invoice_url TEXT,
    billing_date DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- 3. Enable RLS on Invoices
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;

-- 4. Create RLS Policies for Invoices
CREATE POLICY "Isolate invoices" ON public.invoices
FOR ALL USING (business_id = get_auth_business_id());

-- 5. Set billing email for existing businesses if null
UPDATE public.businesses SET billing_email = email WHERE billing_email IS NULL;
