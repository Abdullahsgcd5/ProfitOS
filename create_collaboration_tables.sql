-- Migration: Phase 24 - Internal Staff Collaboration

-- 1. Create Announcements Table
CREATE TABLE IF NOT EXISTS public.announcements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    is_priority BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Create Staff Tasks Table
CREATE TABLE IF NOT EXISTS public.staff_tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    created_by UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    assigned_to UUID REFERENCES public.users(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    description TEXT,
    due_date TIMESTAMPTZ,
    status TEXT DEFAULT 'Pending', -- Pending, In Progress, Completed
    priority TEXT DEFAULT 'Medium', -- Low, Medium, High
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Enable RLS
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_tasks ENABLE ROW LEVEL SECURITY;

-- 4. RLS Policy for Announcements
CREATE POLICY "Announcements are isolated by business_id" ON public.announcements
    FOR ALL
    USING (business_id = (SELECT business_id FROM public.users WHERE id = auth.uid()));

-- 5. RLS Policy for Staff Tasks
CREATE POLICY "Staff tasks are isolated by business_id" ON public.staff_tasks
    FOR ALL
    USING (business_id = (SELECT business_id FROM public.users WHERE id = auth.uid()));

-- 6. Add Indexes
CREATE INDEX IF NOT EXISTS idx_announcements_business ON public.announcements(business_id);
CREATE INDEX IF NOT EXISTS idx_staff_tasks_business ON public.staff_tasks(business_id);
CREATE INDEX IF NOT EXISTS idx_staff_tasks_assigned ON public.staff_tasks(assigned_to);
