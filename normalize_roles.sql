-- Normalize User Roles to match the frontend system keys
-- admin, staff, owner

UPDATE public.users
SET role = 'admin'
WHERE role IN ('Administrator', 'admin');

UPDATE public.users
SET role = 'staff'
WHERE role IN ('Sales Manager', 'Inventory Staff', 'Staff Member', 'staff');

UPDATE public.users
SET role = 'owner'
WHERE role IN ('Business Owner', 'owner');

-- Verify the changes
SELECT email, role FROM public.users;
