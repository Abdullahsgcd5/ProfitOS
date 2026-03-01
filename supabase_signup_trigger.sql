-- Run this in your Supabase SQL Editor to automatically handle new signups!
-- This trigger automatically creates a new Business and links the User instantly when they register.

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
DECLARE
  new_business_id UUID;
BEGIN
  -- 1. Create a new Business wrapper for this owner
  INSERT INTO public.businesses (name, slug)
  VALUES (
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'My') || '''s Business',
    LOWER(REGEXP_REPLACE(COALESCE(NEW.raw_user_meta_data->>'full_name', 'my') || '-' || substring(NEW.id::text from 1 for 6), '[^a-zA-Z0-9]+', '-', 'g'))
  )
  RETURNING id INTO new_business_id;

  -- 2. Create the associated public.users record linked directly
  INSERT INTO public.users (business_id, full_name, email, role)
  VALUES (
    new_business_id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.email,
    'owner'
  );
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop trigger if it already exists to prevent duplication
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Bind the trigger to Supabase Auth inserts
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
