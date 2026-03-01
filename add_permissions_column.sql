-- Add permissions column to users table
ALTER TABLE public.users 
ADD COLUMN IF NOT EXISTS permissions JSONB DEFAULT '{
  "view_dashboard": true,
  "manage_inventory": true,
  "manage_sales": true,
  "view_profit_reports": false,
  "manage_expenses": false,
  "manage_loans": false,
  "manage_settings": false,
  "manage_users": false,
  "view_pdf_reports": true
}'::JSONB;

-- Comment on the column for clarity
COMMENT ON COLUMN public.users.permissions IS 'Granular permission overrides for the user (JSONB)';

-- Verify the column was added
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'users' AND column_name = 'permissions';
