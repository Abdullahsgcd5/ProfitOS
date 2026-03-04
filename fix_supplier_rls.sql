-- Fix RLS Policies for Suppliers and Purchase Orders
-- The previous policy lacked a WITH CHECK clause, causing INSERTs to fail due to RLS violations.
-- It's also safer in this app to match against auth.jwt()->>'email' to ensure the user context is fully resolved.

DROP POLICY IF EXISTS "Suppliers are isolated by business_id" ON public.suppliers;

CREATE POLICY "Suppliers are isolated by business_id" ON public.suppliers
    FOR ALL
    USING (business_id = (SELECT business_id FROM public.users WHERE email = auth.jwt()->>'email'))
    WITH CHECK (business_id = (SELECT business_id FROM public.users WHERE email = auth.jwt()->>'email'));

DROP POLICY IF EXISTS "Purchase Orders are isolated by business_id" ON public.purchase_orders;

CREATE POLICY "Purchase Orders are isolated by business_id" ON public.purchase_orders
    FOR ALL
    USING (business_id = (SELECT business_id FROM public.users WHERE email = auth.jwt()->>'email'))
    WITH CHECK (business_id = (SELECT business_id FROM public.users WHERE email = auth.jwt()->>'email'));
