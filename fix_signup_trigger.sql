-- Drop the old trigger so we can replace the function cleanly
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
DECLARE
  existing_user_id UUID;
  existing_business_id UUID;
  new_business_id UUID;
BEGIN
  -- Check if this email was already invited by a Business Owner
  SELECT id, business_id INTO existing_user_id, existing_business_id 
  FROM public.users WHERE email = NEW.email LIMIT 1;

  IF existing_user_id IS NOT NULL THEN
    -- The user was invited.
    -- Update the existing record to mark them Active and link their actual Auth ID
    UPDATE public.users 
    SET id = NEW.id, status = 'Active', full_name = COALESCE(NEW.raw_user_meta_data->>'full_name', full_name)
    WHERE email = NEW.email;
    
    RETURN NEW;
  END IF;

  -- If not invited, they are a brand new Owner joining the platform.
  -- 1. Create a new Business wrapper for this owner
  INSERT INTO public.businesses (name, slug)
  VALUES (
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'My') || '''s Business',
    LOWER(REGEXP_REPLACE(COALESCE(NEW.raw_user_meta_data->>'full_name', 'my') || '-' || substring(NEW.id::text from 1 for 6), '[^a-zA-Z0-9]+', '-', 'g'))
  )
  RETURNING id INTO new_business_id;

  -- 2. Create the associated public.users record linked directly
  INSERT INTO public.users (id, business_id, full_name, email, role)
  VALUES (
    NEW.id,
    new_business_id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.email,
    'owner'
  );
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Bind the trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
