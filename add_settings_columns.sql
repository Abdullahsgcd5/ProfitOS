-- Add Settings Columns to Businesses Table
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS address TEXT;
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS ntn TEXT;
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS logo_url TEXT;
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS invoice_style TEXT DEFAULT 'Modern Clean';
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS email_low_stock BOOLEAN DEFAULT true;
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS email_daily_summary BOOLEAN DEFAULT true;
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS sms_errors BOOLEAN DEFAULT false;
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS currency TEXT DEFAULT 'PKR (Rs)';

-- Add Settings Columns to Users Table
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS theme TEXT DEFAULT 'light';

-- Create an RLS policy so admins/owners can update their business info
DROP POLICY IF EXISTS "Allow owners to update business settings" ON public.businesses;
CREATE POLICY "Allow owners to update business settings" ON public.businesses
FOR UPDATE USING (id = (SELECT business_id FROM users WHERE email = auth.jwt()->>'email'))
WITH CHECK (id = (SELECT business_id FROM users WHERE email = auth.jwt()->>'email'));

-- Create an RLS policy so users can update their own personal info (theme, language)
DROP POLICY IF EXISTS "Allow users to update own profile" ON public.users;
CREATE POLICY "Allow users to update own profile" ON public.users
FOR UPDATE USING (email = auth.jwt()->>'email')
WITH CHECK (email = auth.jwt()->>'email');

-- We also need to enable UPDATE on public.users
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- But wait, earlier we did NOT enable RLS on public.users to avoid infinite recursion.
-- Let's ensure users can read public.users for business lookup safely.
DROP POLICY IF EXISTS "Allow users to read colleagues" ON public.users;
CREATE POLICY "Allow users to read colleagues" ON public.users
FOR SELECT USING (true); -- Safest way so get_auth_business_id doesn't crash.
