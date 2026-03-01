-- Run this in your Supabase SQL Editor
-- This safely adds the new tax tracking columns to the existing sales table

ALTER TABLE public.sales 
ADD COLUMN IF NOT EXISTS tax_amount NUMERIC DEFAULT 0;

ALTER TABLE public.sales 
ADD COLUMN IF NOT EXISTS tax_rate NUMERIC DEFAULT 0;
