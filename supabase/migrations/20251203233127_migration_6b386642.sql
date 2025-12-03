-- Drop the existing policies
DROP POLICY IF EXISTS "Allow admins to insert pricing plans" ON pricing_plans;
DROP POLICY IF EXISTS "Allow admins to update pricing plans" ON pricing_plans;
DROP POLICY IF EXISTS "Allow admins to delete pricing plans" ON pricing_plans;

-- Create new policies that include owner, admin, and super_admin roles
-- Policy for INSERT: Only owners, admins and super_admins can insert pricing plans
CREATE POLICY "Allow admins to insert pricing plans" 
ON pricing_plans FOR INSERT 
WITH CHECK (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role IN ('owner', 'admin', 'super_admin')
  )
);

-- Policy for UPDATE: Only owners, admins and super_admins can update pricing plans
CREATE POLICY "Allow admins to update pricing plans" 
ON pricing_plans FOR UPDATE 
USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role IN ('owner', 'admin', 'super_admin')
  )
);

-- Policy for DELETE: Only owners, admins and super_admins can delete pricing plans
CREATE POLICY "Allow admins to delete pricing plans" 
ON pricing_plans FOR DELETE 
USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role IN ('owner', 'admin', 'super_admin')
  )
);