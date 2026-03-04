-- Migration: Phase 22 - Advanced Audit Logs & Compliance

-- 1. Create Audit Logs Table
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    action_type TEXT NOT NULL, -- e.g., 'SALE_DELETE', 'PRODUCT_EDIT', 'LOGIN'
    entity_type TEXT, -- e.g., 'Sale', 'Product'
    entity_id UUID,
    old_data JSONB,
    new_data JSONB,
    ip_address TEXT,
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Enable RLS
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- 3. Create RLS Policies
-- Only owners and admins should be able to view audit logs for their business
CREATE POLICY "Audit logs isolated by business_id" ON public.audit_logs
    FOR SELECT USING (
        business_id = (SELECT business_id FROM public.users WHERE id = auth.uid()) 
        AND (SELECT role FROM public.users WHERE id = auth.uid()) IN ('owner', 'admin')
    );

CREATE POLICY "System can insert audit logs" ON public.audit_logs
    FOR INSERT WITH CHECK (
        business_id = (SELECT business_id FROM public.users WHERE id = auth.uid())
    );

-- 4. Add Indexes for performance
CREATE INDEX IF NOT EXISTS idx_audit_business ON public.audit_logs(business_id);
CREATE INDEX IF NOT EXISTS idx_audit_created ON public.audit_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_audit_action ON public.audit_logs(action_type);
