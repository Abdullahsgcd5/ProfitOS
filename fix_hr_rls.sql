-- Fix RLS Policies for Payroll and Attendance
-- Identical issue to Suppliers: missing WITH CHECK clause and using auth.uid() instead of auth.jwt()->>'email'.

DROP POLICY IF EXISTS "Attendance is isolated by business_id" ON public.attendance;

CREATE POLICY "Attendance is isolated by business_id" ON public.attendance
    FOR ALL
    USING (business_id = (SELECT business_id FROM public.users WHERE email = auth.jwt()->>'email'))
    WITH CHECK (business_id = (SELECT business_id FROM public.users WHERE email = auth.jwt()->>'email'));

DROP POLICY IF EXISTS "Payroll is isolated by business_id" ON public.payroll;

CREATE POLICY "Payroll is isolated by business_id" ON public.payroll
    FOR ALL
    USING (business_id = (SELECT business_id FROM public.users WHERE email = auth.jwt()->>'email'))
    WITH CHECK (business_id = (SELECT business_id FROM public.users WHERE email = auth.jwt()->>'email'));
