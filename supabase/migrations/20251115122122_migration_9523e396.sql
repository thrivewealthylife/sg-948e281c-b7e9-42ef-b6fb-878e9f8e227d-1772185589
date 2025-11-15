-- Drop the incorrect policies on courses table
DROP POLICY IF EXISTS "Admins can manage all records" ON courses;
DROP POLICY IF EXISTS "Users can view published records" ON courses;

-- Create correct admin-based policies for courses
-- Policy 1: Admins can do everything
CREATE POLICY "Admins have full access to courses"
ON courses
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role IN ('admin', 'owner', 'superadmin')
  )
);

-- Policy 2: All authenticated users can view published courses
CREATE POLICY "Authenticated users can view published courses"
ON courses
FOR SELECT
USING (
  auth.uid() IS NOT NULL
  AND is_published = true
);