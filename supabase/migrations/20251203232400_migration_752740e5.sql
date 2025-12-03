-- Add missing RLS policies for pricing_plans table
-- These policies allow authenticated users to INSERT and UPDATE pricing plans

-- Policy: Allow authenticated users to insert new pricing plans
CREATE POLICY "Authenticated users can insert pricing plans"
ON pricing_plans
FOR INSERT
TO authenticated
WITH CHECK (true);

-- Policy: Allow authenticated users to update existing pricing plans
CREATE POLICY "Authenticated users can update pricing plans"
ON pricing_plans
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

-- Policy: Allow authenticated users to delete pricing plans (for completeness)
CREATE POLICY "Authenticated users can delete pricing plans"
ON pricing_plans
FOR DELETE
TO authenticated
USING (true);