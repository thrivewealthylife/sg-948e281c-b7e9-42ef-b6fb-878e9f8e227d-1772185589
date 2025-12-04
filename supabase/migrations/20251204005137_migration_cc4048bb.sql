-- Drop the existing price constraint
ALTER TABLE pricing_plans 
DROP CONSTRAINT IF EXISTS pricing_plans_price_check;

-- Add new constraint that allows 0 or positive values
ALTER TABLE pricing_plans 
ADD CONSTRAINT pricing_plans_price_check 
CHECK (price >= 0);