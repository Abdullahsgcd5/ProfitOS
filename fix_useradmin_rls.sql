-- Run this in your Supabase SQL Editor
-- This script replaces the restrictive 'View own profile' policy 
-- with a comprehensive policy that allows Business Owners to view and manage all staff in their business.

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- Drop previous restrictive policies
DROP POLICY IF EXISTS "View own profile" ON public.users;
DROP POLICY IF EXISTS "Isolate users" ON public.users;
DROP POLICY IF EXISTS "Tenant users management" ON public.users;

-- Create comprehensive policy using the secure helper function
-- This allows any authenticated user to SELECT, INSERT, UPDATE, DELETE 
-- inside the users table ALONG AS the row's business_id matches their own business_id.
CREATE POLICY "Tenant users management" ON public.users
FOR ALL 
USING (business_id = public.get_auth_business_id())
WITH CHECK (business_id = public.get_auth_business_id());
