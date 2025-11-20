-- Fix pricing_plans unique constraint to allow multiple billing intervals per plan type
-- This migration resolves the "duplicate key value violates unique constraint" error

-- Step 1: Drop the existing unique constraint on plan_type alone
ALTER TABLE pricing_plans 
  DROP CONSTRAINT IF EXISTS pricing_plans_plan_type_key;

-- Step 2: Add a new unique constraint on (plan_type, billing_interval) combination
-- This allows multiple billing intervals (monthly, annual) for the same plan type
ALTER TABLE pricing_plans 
  ADD CONSTRAINT pricing_plans_plan_type_billing_interval_key 
  UNIQUE (plan_type, billing_interval);

-- Add helpful comment for documentation
COMMENT ON CONSTRAINT pricing_plans_plan_type_billing_interval_key ON pricing_plans IS 
  'Ensures unique combination of plan type and billing interval (e.g., premium-month, premium-year, lifetime-one_time)';
