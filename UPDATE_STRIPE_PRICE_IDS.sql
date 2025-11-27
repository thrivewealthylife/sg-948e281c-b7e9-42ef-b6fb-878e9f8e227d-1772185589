-- INSTRUCTIONS: Update Stripe Price IDs for Pricing Plans
-- 
-- STEP 1: Go to your Stripe Dashboard: https://dashboard.stripe.com/products
-- STEP 2: Find your three Premium products (Monthly, Yearly, Lifetime)
-- STEP 3: For each product, copy the PRICE ID (starts with price_..., NOT prod_...)
-- STEP 4: Replace the placeholder values below with your actual Price IDs
-- STEP 5: Run this SQL in your Supabase SQL Editor

-- Update Premium Monthly Plan (subscription, billed monthly)
UPDATE pricing_plans
SET stripe_price_id = 'price_YOUR_MONTHLY_PRICE_ID_HERE'
WHERE plan_type = 'premium' 
  AND billing_interval = 'month';

-- Update Premium Yearly Plan (subscription, billed annually)
UPDATE pricing_plans
SET stripe_price_id = 'price_YOUR_YEARLY_PRICE_ID_HERE'
WHERE plan_type = 'premium' 
  AND billing_interval = 'year';

-- Update Premium Lifetime Plan (one-time payment)
UPDATE pricing_plans
SET stripe_price_id = 'price_YOUR_LIFETIME_PRICE_ID_HERE'
WHERE plan_type = 'premium' 
  AND billing_interval = 'one_time';

-- Verify the updates
SELECT 
  id,
  plan_type,
  billing_interval,
  price as amount_usd,
  stripe_price_id,
  is_active
FROM pricing_plans
WHERE plan_type = 'premium'
ORDER BY 
  CASE billing_interval
    WHEN 'month' THEN 1
    WHEN 'year' THEN 2
    WHEN 'one_time' THEN 3
  END;

-- IMPORTANT NOTES:
-- 1. Make sure you're using PRICE IDs (price_...), not PRODUCT IDs (prod_...)
-- 2. Verify the billing interval matches your Stripe configuration:
--    - Monthly subscriptions: billing_interval = 'month'
--    - Yearly subscriptions: billing_interval = 'year'
--    - Lifetime/one-time: billing_interval = 'one_time'
-- 3. After updating, refresh your pricing page to see the changes
-- 4. Test checkout with each plan to ensure they work correctly
