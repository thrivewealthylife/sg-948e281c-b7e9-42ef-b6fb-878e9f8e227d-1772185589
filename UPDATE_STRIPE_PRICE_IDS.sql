-- ============================================================================
-- UPDATE STRIPE PRICE IDs FOR PRICING PLANS
-- ============================================================================
-- 
-- BEFORE RUNNING THIS SCRIPT:
-- 1. Go to https://dashboard.stripe.com/products (use your live Stripe account)
-- 2. Find your three Premium products:
--    - Premium Monthly (recurring subscription)
--    - Premium Yearly (recurring subscription)  
--    - Premium Lifetime (one-time payment)
-- 3. Click on each product and copy the PRICE ID (starts with "price_...")
--    ⚠️ IMPORTANT: Use PRICE ID (price_...), NOT PRODUCT ID (prod_...)
-- 4. Replace the placeholders below with your actual Price IDs
-- 5. Run this entire script in Supabase SQL Editor
-- ============================================================================

-- Update Premium Monthly Plan (billed monthly)
UPDATE pricing_plans
SET 
  stripe_price_id = 'price_YOUR_MONTHLY_PRICE_ID_HERE',  -- Replace with your monthly price ID
  updated_at = NOW()
WHERE plan_type = 'premium' 
  AND billing_interval = 'month';

-- Update Premium Yearly Plan (billed annually) 
UPDATE pricing_plans
SET 
  stripe_price_id = 'price_YOUR_YEARLY_PRICE_ID_HERE',  -- Replace with your yearly price ID
  updated_at = NOW()
WHERE plan_type = 'premium' 
  AND billing_interval = 'year';

-- Update Premium Lifetime Plan (one-time payment)
UPDATE pricing_plans
SET 
  stripe_price_id = 'price_YOUR_LIFETIME_PRICE_ID_HERE',  -- Replace with your lifetime price ID
  updated_at = NOW()
WHERE plan_type = 'premium' 
  AND billing_interval = 'one_time';

-- ============================================================================
-- VERIFICATION QUERY - Shows all Premium plans and their Stripe Price IDs
-- ============================================================================
SELECT 
  id,
  plan_type,
  billing_interval,
  price as amount_usd,
  stripe_price_id,
  is_active,
  updated_at
FROM pricing_plans
WHERE plan_type = 'premium'
ORDER BY 
  CASE billing_interval
    WHEN 'month' THEN 1
    WHEN 'year' THEN 2
    WHEN 'one_time' THEN 3
  END;

-- ============================================================================
-- EXPECTED RESULTS AFTER RUNNING:
-- ============================================================================
-- You should see 3 rows with:
-- 1. Monthly plan: billing_interval = 'month', stripe_price_id = 'price_...'
-- 2. Yearly plan: billing_interval = 'year', stripe_price_id = 'price_...'
-- 3. Lifetime plan: billing_interval = 'one_time', stripe_price_id = 'price_...'
--
-- ⚠️ If any stripe_price_id is NULL or starts with 'prod_', you need to fix it!
-- ============================================================================

-- ============================================================================
-- TROUBLESHOOTING
-- ============================================================================
-- 
-- Problem: "Plans still show 'Not configured' after updating"
-- Solution: 
--   1. Verify Price IDs start with 'price_' not 'prod_'
--   2. Refresh your pricing page (hard refresh: Ctrl+Shift+R or Cmd+Shift+R)
--   3. Check the verification query above shows the correct Price IDs
--
-- Problem: "Checkout fails with 'Invalid Price ID' error"
-- Solution:
--   1. Verify you're using LIVE mode Price IDs (not test mode)
--   2. Ensure billing_interval matches your Stripe product configuration
--   3. Check that the Price IDs are active in your Stripe Dashboard
--
-- Problem: "I don't have these products in Stripe yet"
-- Solution:
--   1. Go to https://dashboard.stripe.com/products
--   2. Click "Add product" for each plan type
--   3. Set pricing: Monthly ($29/mo), Yearly ($199/yr), Lifetime ($399 one-time)
--   4. Copy the Price IDs and update this script
-- ============================================================================
