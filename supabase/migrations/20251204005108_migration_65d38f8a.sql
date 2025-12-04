-- Drop the existing constraint
ALTER TABLE pricing_plans 
DROP CONSTRAINT IF EXISTS pricing_plans_plan_type_check;

-- Add new constraint that includes 'free', 'premium', and 'lifetime'
ALTER TABLE pricing_plans 
ADD CONSTRAINT pricing_plans_plan_type_check 
CHECK (plan_type = ANY (ARRAY['free'::text, 'premium'::text, 'lifetime'::text]));