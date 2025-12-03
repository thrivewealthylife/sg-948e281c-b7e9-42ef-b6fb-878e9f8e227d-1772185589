-- Drop the overly permissive policies that allow any authenticated user to modify pricing
DROP POLICY IF EXISTS "Authenticated users can delete pricing plans" ON pricing_plans;
DROP POLICY IF EXISTS "Authenticated users can insert pricing plans" ON pricing_plans;
DROP POLICY IF EXISTS "Authenticated users can update pricing plans" ON pricing_plans;

-- Also remove duplicate SELECT policies (keep only one)
DROP POLICY IF EXISTS "Anyone can view active pricing plans" ON pricing_plans;