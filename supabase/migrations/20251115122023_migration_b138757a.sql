-- Drop existing policies on course_lessons table
DROP POLICY IF EXISTS "Users can view their own records" ON course_lessons;
DROP POLICY IF EXISTS "Users can insert their own records" ON course_lessons;
DROP POLICY IF EXISTS "Users can update their own records" ON course_lessons;
DROP POLICY IF EXISTS "Users can delete their own records" ON course_lessons;

-- Create admin-only policies for course_lessons table
CREATE POLICY "Admins can view all lessons" ON course_lessons 
  FOR SELECT 
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('admin', 'owner', 'superadmin')
    )
    OR EXISTS (
      SELECT 1 FROM course_modules 
      JOIN courses ON courses.id = course_modules.course_id 
      WHERE course_modules.id = course_lessons.module_id 
      AND courses.is_published = true
    )
  );

CREATE POLICY "Admins can insert lessons" ON course_lessons 
  FOR INSERT 
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('admin', 'owner', 'superadmin')
    )
  );

CREATE POLICY "Admins can update lessons" ON course_lessons 
  FOR UPDATE 
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('admin', 'owner', 'superadmin')
    )
  );

CREATE POLICY "Admins can delete lessons" ON course_lessons 
  FOR DELETE 
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('admin', 'owner', 'superadmin')
    )
  );