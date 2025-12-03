-- First, drop the existing policies that are too permissive
DROP POLICY IF EXISTS "Allow authenticated users to insert pricing plans" ON pricing_plans;
DROP POLICY IF EXISTS "Allow authenticated users to update pricing plans" ON pricing_plans;
DROP POLICY IF EXISTS "Allow authenticated users to delete pricing plans" ON pricing_plans;

-- Create new policies that check for admin role
-- Policy for INSERT: Only admins and super_admins can insert pricing plans
CREATE POLICY "Allow admins to insert pricing plans" 
ON pricing_plans FOR INSERT 
WITH CHECK (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role IN ('admin', 'super_admin')
  )
);

-- Policy for UPDATE: Only admins and super_admins can update pricing plans
CREATE POLICY "Allow admins to update pricing plans" 
ON pricing_plans FOR UPDATE 
USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role IN ('admin', 'super_admin')
  )
);

-- Policy for DELETE: Only admins and super_admins can delete pricing plans
CREATE POLICY "Allow admins to delete pricing plans" 
ON pricing_plans FOR DELETE 
USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role IN ('admin', 'super_admin')
  )
);