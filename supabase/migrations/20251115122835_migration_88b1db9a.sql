-- Temporary fix: Create a more permissive policy for course creation
-- This will allow INSERT operations when the user is authenticated and is an admin
DROP POLICY IF EXISTS "Admins can create courses" ON courses;

CREATE POLICY "Admins can create courses" ON courses
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role IN ('admin', 'owner', 'superadmin')
  )
);

-- Also recreate the SELECT policy to ensure admins can view all courses
DROP POLICY IF EXISTS "Admins can view all courses" ON courses;

CREATE POLICY "Admins can view all courses" ON courses
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role IN ('admin', 'owner', 'superadmin')
  )
  OR is_published = true
);

-- Recreate UPDATE and DELETE policies
DROP POLICY IF EXISTS "Admins can update courses" ON courses;

CREATE POLICY "Admins can update courses" ON courses
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role IN ('admin', 'owner', 'superadmin')
  )
);

DROP POLICY IF EXISTS "Admins can delete courses" ON courses;

CREATE POLICY "Admins can delete courses" ON courses
FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role IN ('admin', 'owner', 'superadmin')
  )
);