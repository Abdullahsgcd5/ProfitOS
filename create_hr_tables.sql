-- Migration: Phase 17 - Staff Payroll & Attendance

-- 1. Create Attendance Table
CREATE TABLE IF NOT EXISTS public.attendance (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    check_in TIMESTAMPTZ DEFAULT now(),
    check_out TIMESTAMPTZ,
    notes TEXT,
    status TEXT DEFAULT 'Present', -- Present, Late, Overtime, Absent, Leave
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Create Payroll Table
CREATE TABLE IF NOT EXISTS public.payroll (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    month_year TEXT NOT NULL, -- Format: MM-YYYY
    base_salary NUMERIC(15, 2) DEFAULT 0,
    bonus NUMERIC(15, 2) DEFAULT 0,
    deductions NUMERIC(15, 2) DEFAULT 0,
    net_salary NUMERIC(15, 2) GENERATED ALWAYS AS (base_salary + bonus - deductions) STORED,
    payment_status TEXT DEFAULT 'Pending', -- Pending, Paid
    paid_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(user_id, month_year) -- Ensure one payroll per user per month
);

-- 3. Enable RLS
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payroll ENABLE ROW LEVEL SECURITY;

-- 4. Create RLS Policies for Attendance
CREATE POLICY "Attendance is isolated by business_id" ON public.attendance
    FOR ALL
    USING (business_id = (SELECT business_id FROM public.users WHERE id = auth.uid()));

-- 5. Create RLS Policies for Payroll
CREATE POLICY "Payroll is isolated by business_id" ON public.payroll
    FOR ALL
    USING (business_id = (SELECT business_id FROM public.users WHERE id = auth.uid()));

-- 6. Add Indexes
CREATE INDEX IF NOT EXISTS idx_attendance_business ON public.attendance(business_id);
CREATE INDEX IF NOT EXISTS idx_attendance_user ON public.attendance(user_id);
CREATE INDEX IF NOT EXISTS idx_payroll_business ON public.payroll(business_id);
CREATE INDEX IF NOT EXISTS idx_payroll_user ON public.payroll(user_id);
CREATE INDEX IF NOT EXISTS idx_payroll_month ON public.payroll(month_year);
