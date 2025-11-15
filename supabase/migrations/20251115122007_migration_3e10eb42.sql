-- Drop existing policies on courses table
DROP POLICY IF EXISTS "Users can view their own records" ON courses;
DROP POLICY IF EXISTS "Users can insert their own records" ON courses;
DROP POLICY IF EXISTS "Users can update their own records" ON courses;
DROP POLICY IF EXISTS "Users can delete their own records" ON courses;

-- Create admin-only policies for courses table
CREATE POLICY "Admins can view all courses" ON courses 
  FOR SELECT 
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('admin', 'owner', 'superadmin')
    )
    OR is_published = true
  );

CREATE POLICY "Admins can insert courses" ON courses 
  FOR INSERT 
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('admin', 'owner', 'superadmin')
    )
  );

CREATE POLICY "Admins can update courses" ON courses 
  FOR UPDATE 
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('admin', 'owner', 'superadmin')
    )
  );

CREATE POLICY "Admins can delete courses" ON courses 
  FOR DELETE 
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('admin', 'owner', 'superadmin')
    )
  );