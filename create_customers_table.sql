-- Phase 8: Customer Management System
-- Run this in your Supabase SQL Editor

-- 1. Create the customers table
CREATE TABLE IF NOT EXISTS public.customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    phone TEXT,
    email TEXT,
    address TEXT,
    total_purchases NUMERIC DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Enable Row Level Security
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;

-- 3. Create RLS Policy for multi-tenant isolation
CREATE POLICY "Isolate business data" ON public.customers
    FOR ALL
    USING (business_id = (SELECT business_id FROM users WHERE email = auth.jwt() ->> 'email'));

-- 4. Create an index for faster lookups by business_id and name
CREATE INDEX IF NOT EXISTS idx_customers_business_id ON public.customers(business_id);
CREATE INDEX IF NOT EXISTS idx_customers_name ON public.customers(name);
