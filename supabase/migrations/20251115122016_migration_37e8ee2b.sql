-- Drop existing policies on course_modules table
DROP POLICY IF EXISTS "Users can view their own records" ON course_modules;
DROP POLICY IF EXISTS "Users can insert their own records" ON course_modules;
DROP POLICY IF EXISTS "Users can update their own records" ON course_modules;
DROP POLICY IF EXISTS "Users can delete their own records" ON course_modules;

-- Create admin-only policies for course_modules table
CREATE POLICY "Admins can view all modules" ON course_modules 
  FOR SELECT 
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('admin', 'owner', 'superadmin')
    )
    OR EXISTS (
      SELECT 1 FROM courses 
      WHERE courses.id = course_modules.course_id 
      AND courses.is_published = true
    )
  );

CREATE POLICY "Admins can insert modules" ON course_modules 
  FOR INSERT 
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('admin', 'owner', 'superadmin')
    )
  );

CREATE POLICY "Admins can update modules" ON course_modules 
  FOR UPDATE 
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('admin', 'owner', 'superadmin')
    )
  );

CREATE POLICY "Admins can delete modules" ON course_modules 
  FOR DELETE 
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('admin', 'owner', 'superadmin')
    )
  );