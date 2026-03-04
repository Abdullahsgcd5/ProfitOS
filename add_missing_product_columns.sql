-- Migration: Phase 7.1 - Add Supplier Relation and Stock Thresholds to Products
ALTER TABLE public.products 
ADD COLUMN IF NOT EXISTS supplier_id UUID REFERENCES public.suppliers(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS min_stock_level INTEGER DEFAULT 5,
ADD COLUMN IF NOT EXISTS unit TEXT DEFAULT 'pcs';

-- Add index for performance
CREATE INDEX IF NOT EXISTS idx_products_supplier ON public.products(supplier_id);
