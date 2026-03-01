-- Run this in your Supabase SQL Editor to cleanly fix the User profile fetching issue
-- It grants reading access to users for their OWN profile, without any recursion loops!

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "View own profile" ON public.users;

CREATE POLICY "View own profile" ON public.users 
  FOR SELECT 
  USING (email = auth.jwt()->>'email');
