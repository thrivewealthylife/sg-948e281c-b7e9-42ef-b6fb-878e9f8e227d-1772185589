
-- ============================================================================
-- UPDATE STRIPE PRICE IDs FOR THRIVE WEALTHY LIFE (CANADA - CAD)
-- ============================================================================
-- 
-- ✅ READY TO RUN - All Price IDs are filled in with your Canadian pricing
-- 
-- INSTRUCTIONS:
-- 1. Copy this entire script
-- 2. Go to https://nqrvzoprqfoowqxkxynr.supabase.co (your Supabase project)
-- 3. Click "SQL Editor" in the left sidebar
-- 4. Click "New query"
-- 5. Paste this entire script
-- 6. Click "Run" or press Cmd+Enter (Mac) / Ctrl+Enter (Windows)
-- 7. Verify the results at the bottom
-- ============================================================================

-- Update Premium Monthly Plan (29 CAD/month)
UPDATE pricing_plans
SET 
  stripe_price_id = 'price_1SVhuqHvDMogflEtxt1fBZ7i',
  price = 29,
  currency = 'CAD',
  updated_at = NOW()
WHERE plan_type = 'premium' 
  AND billing_interval = 'month';

-- Update Premium Yearly Plan (199 CAD/year)
UPDATE pricing_plans
SET 
  stripe_price_id = 'price_1SVhVRHvDMogflEt6y0lZvFY',
  price = 199,
  currency = 'CAD',
  updated_at = NOW()
WHERE plan_type = 'premium' 
  AND billing_interval = 'year';

-- Update Premium Lifetime Plan (399 CAD one-time)
UPDATE pricing_plans
SET 
  stripe_price_id = 'price_1SVhQPHvDMogflEtJmvkOtU6',
  price = 399,
  currency = 'CAD',
  updated_at = NOW()
WHERE plan_type = 'premium' 
  AND billing_interval = 'one_time';

-- ============================================================================
-- VERIFICATION QUERY - Shows all Premium plans with Canadian pricing
-- ============================================================================
SELECT 
  id,
  plan_type,
  billing_interval,
  price,
  currency,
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
-- EXPECTED RESULTS:
-- ============================================================================
-- You should see 3 rows:
-- 
-- Row 1 - Monthly:
--   billing_interval: month
--   price: 29
--   currency: CAD
--   stripe_price_id: price_1SVhuqHvDMogflEtxt1fBZ7i
-- 
-- Row 2 - Yearly:
--   billing_interval: year
--   price: 199
--   currency: CAD
--   stripe_price_id: price_1SVhVRHvDMogflEt6y0lZvFY
-- 
-- Row 3 - Lifetime:
--   billing_interval: one_time
--   price: 399
--   currency: CAD
--   stripe_price_id: price_1SVhQPHvDMogflEtJmvkOtU6
-- 
-- ✅ All is_active should be TRUE
-- ✅ All updated_at timestamps should be current
-- ============================================================================

-- ============================================================================
-- NEXT STEPS AFTER RUNNING:
-- ============================================================================
-- 1. Verify the results above show all 3 plans with correct Price IDs
-- 2. Go to your pricing page: https://3000-948e281c-b7e9-42ef-b6fb-878e9f8e227d.softgen.dev/pricing
-- 3. Refresh the page (Cmd+Shift+R on Mac or Ctrl+Shift+R on Windows)
-- 4. Verify:
--    ✅ Monthly plan shows "29 CAD/month"
--    ✅ Yearly plan shows "199 CAD/year"
--    ✅ Lifetime plan shows "399 CAD"
--    ✅ All "Get [Plan]" buttons are enabled (not disabled)
-- 5. Test checkout by clicking one of the buttons
-- 6. You should be redirected to Stripe Checkout with correct pricing
-- ============================================================================

-- ============================================================================
-- TROUBLESHOOTING:
-- ============================================================================
-- 
-- ❌ Problem: Buttons still say "Not configured"
-- ✅ Solution: Hard refresh the pricing page (Cmd+Shift+R / Ctrl+Shift+R)
-- 
-- ❌ Problem: Checkout fails with "Invalid Price ID"
-- ✅ Solution: 
--    1. Verify these Price IDs exist in your Stripe Dashboard
--    2. Go to https://dashboard.stripe.com/products
--    3. Confirm each Price ID matches exactly
-- 
-- ❌ Problem: Currency shows USD instead of CAD
-- ✅ Solution: Re-run this script to update the currency field
-- 
-- ❌ Problem: Coupon validation fails
-- ✅ Solution: Make sure your Stripe coupons are set to "all currencies" or specifically "CAD"
-- ============================================================================
