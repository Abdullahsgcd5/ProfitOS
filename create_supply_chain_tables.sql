-- Migration: Phase 16 - Supply Chain & Purchase Orders

-- 1. Create Suppliers Table
CREATE TABLE IF NOT EXISTS public.suppliers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    contact_person TEXT,
    email TEXT,
    phone TEXT,
    address TEXT,
    category TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Create Purchase Orders Table
CREATE TABLE IF NOT EXISTS public.purchase_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    supplier_id UUID NOT NULL REFERENCES public.suppliers(id) ON DELETE CASCADE,
    items JSONB NOT NULL DEFAULT '[]'::jsonb,
    status TEXT NOT NULL DEFAULT 'Draft', -- Options: Draft, Sent, Received, Canceled
    total_amount NUMERIC(15, 2) DEFAULT 0,
    expected_delivery DATE,
    received_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Enable RLS
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_orders ENABLE ROW LEVEL SECURITY;

-- 4. Create RLS Policies for Suppliers
CREATE POLICY "Suppliers are isolated by business_id" ON public.suppliers
    FOR ALL
    USING (business_id = (SELECT business_id FROM public.users WHERE id = auth.uid()));

-- 5. Create RLS Policies for Purchase Orders
CREATE POLICY "Purchase Orders are isolated by business_id" ON public.purchase_orders
    FOR ALL
    USING (business_id = (SELECT business_id FROM public.users WHERE id = auth.uid()));

-- 6. Add Indexes for Performance
CREATE INDEX IF NOT EXISTS idx_suppliers_business ON public.suppliers(business_id);
CREATE INDEX IF NOT EXISTS idx_po_business ON public.purchase_orders(business_id);
CREATE INDEX IF NOT EXISTS idx_po_supplier ON public.purchase_orders(supplier_id);
