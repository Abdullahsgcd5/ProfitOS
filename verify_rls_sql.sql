-- SQL Script to verify RLS Policies for BizManage

-- ==========================================================
-- TEST 1: Tech Solutions Owner (muhammadabdullah44388@gmail.com)
-- ==========================================================
BEGIN;

  -- Mock the Supabase Auth context for Tech Solutions
  SET LOCAL role = 'authenticated';
  SET LOCAL request.jwt.claims = '{"email": "muhammadabdullah44388@gmail.com"}';
  
  -- Query Products
  SELECT 'Tech Solutions Products' AS test_case, id, name, category, business_id 
  FROM public.products;
  
  -- Query Sales
  SELECT 'Tech Solutions Sales' AS test_case, id, customer_name, total_amount, business_id 
  FROM public.sales;

ROLLBACK;

-- ==========================================================
-- TEST 2: Global Traders Owner (usman@global.com)
-- ==========================================================
BEGIN;

  -- Mock the Supabase Auth context for Global Traders
  SET LOCAL role = 'authenticated';
  SET LOCAL request.jwt.claims = '{"email": "usman@global.com"}';
  
  -- Query Products
  SELECT 'Global Traders Products' AS test_case, id, name, category, business_id 
  FROM public.products;
  
  -- Query Sales
  SELECT 'Global Traders Sales' AS test_case, id, customer_name, total_amount, business_id 
  FROM public.sales;

ROLLBACK;

-- ==========================================================
-- TEST 3: Unauthenticated / Random User
-- ==========================================================
BEGIN;

  -- Mock the Supabase Auth context for an unknown user
  SET LOCAL role = 'authenticated';
  SET LOCAL request.jwt.claims = '{"email": "nobody@example.com"}';
  
  -- Query Products
  SELECT 'Unknown User Products (Should be empty)' AS test_case, id, name 
  FROM public.products;

ROLLBACK;
