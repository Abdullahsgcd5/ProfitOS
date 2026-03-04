-- Phase 11: Create Notifications Table
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    business_id UUID REFERENCES public.businesses(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT DEFAULT 'info', -- 'info', 'warning', 'alert', 'success'
    is_read BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable Row Level Security (RLS)
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Create Policies for Data Isolation
CREATE POLICY "Users can view their business notifications" 
ON public.notifications FOR SELECT 
USING (business_id = (SELECT business_id FROM users WHERE email = auth.jwt() ->> 'email'));

CREATE POLICY "Users can insert their business notifications" 
ON public.notifications FOR INSERT 
WITH CHECK (business_id = (SELECT business_id FROM users WHERE email = auth.jwt() ->> 'email'));

CREATE POLICY "Users can update their business notifications" 
ON public.notifications FOR UPDATE 
USING (business_id = (SELECT business_id FROM users WHERE email = auth.jwt() ->> 'email'));

CREATE POLICY "Users can delete their business notifications" 
ON public.notifications FOR DELETE 
USING (business_id = (SELECT business_id FROM users WHERE email = auth.jwt() ->> 'email'));
