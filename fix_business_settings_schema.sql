-- Migration: Phase 7.2 - Add Missing Business Settings Columns
ALTER TABLE public.businesses 
ADD COLUMN IF NOT EXISTS pdf_header TEXT,
ADD COLUMN IF NOT EXISTS pdf_footer TEXT,
ADD COLUMN IF NOT EXISTS tax_rate NUMERIC DEFAULT 0;

-- Ensure RLS allows updates for owners/admins
DROP POLICY IF EXISTS "Allow owners to update business settings" ON public.businesses;
CREATE POLICY "Allow owners to update business settings" ON public.businesses
FOR UPDATE USING (id = (SELECT business_id FROM public.users WHERE email = auth.jwt()->>'email'))
WITH CHECK (id = (SELECT business_id FROM public.users WHERE email = auth.jwt()->>'email'));
