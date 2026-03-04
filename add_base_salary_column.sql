-- Add missing base_salary column to the users table
-- This allows the Payroll system to automatically generate salaries

ALTER TABLE public.users 
ADD COLUMN IF NOT EXISTS base_salary NUMERIC(15, 2) DEFAULT 0;
