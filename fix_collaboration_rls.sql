-- Fix RLS Policies for Announcements and Staff Tasks
-- Identical issue to Suppliers and Payroll: missing WITH CHECK clause and using auth.uid() instead of auth.jwt()->>'email'.

DROP POLICY IF EXISTS "Announcements are isolated by business_id" ON public.announcements;

CREATE POLICY "Announcements are isolated by business_id" ON public.announcements
    FOR ALL
    USING (business_id = (SELECT business_id FROM public.users WHERE email = auth.jwt()->>'email'))
    WITH CHECK (business_id = (SELECT business_id FROM public.users WHERE email = auth.jwt()->>'email'));

DROP POLICY IF EXISTS "Staff tasks are isolated by business_id" ON public.staff_tasks;

CREATE POLICY "Staff tasks are isolated by business_id" ON public.staff_tasks
    FOR ALL
    USING (business_id = (SELECT business_id FROM public.users WHERE email = auth.jwt()->>'email'))
    WITH CHECK (business_id = (SELECT business_id FROM public.users WHERE email = auth.jwt()->>'email'));
