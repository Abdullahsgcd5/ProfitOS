-- Migration: Phase 25 - Expense Approval Workflows

-- 1. Add status and approval columns to expenses
ALTER TABLE public.expenses 
ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'Approved',
ADD COLUMN IF NOT EXISTS approved_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS rejection_reason TEXT;

-- 2. Update existing records to 'Approved'
UPDATE public.expenses SET status = 'Approved' WHERE status IS NULL;

-- 3. Add index for performance
CREATE INDEX IF NOT EXISTS idx_expenses_status ON public.expenses(status);
