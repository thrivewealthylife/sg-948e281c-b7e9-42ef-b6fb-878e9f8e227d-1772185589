-- Drop existing policies on lesson_tasks table
DROP POLICY IF EXISTS "Users can view their own records" ON lesson_tasks;
DROP POLICY IF EXISTS "Users can insert their own records" ON lesson_tasks;
DROP POLICY IF EXISTS "Users can update their own records" ON lesson_tasks;
DROP POLICY IF EXISTS "Users can delete their own records" ON lesson_tasks;

-- Create admin-only policies for lesson_tasks table
CREATE POLICY "Admins can view all tasks" ON lesson_tasks 
  FOR SELECT 
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('admin', 'owner', 'superadmin')
    )
    OR EXISTS (
      SELECT 1 FROM course_lessons 
      JOIN course_modules ON course_modules.id = course_lessons.module_id 
      JOIN courses ON courses.id = course_modules.course_id 
      WHERE course_lessons.id = lesson_tasks.lesson_id 
      AND courses.is_published = true
    )
  );

CREATE POLICY "Admins can insert tasks" ON lesson_tasks 
  FOR INSERT 
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('admin', 'owner', 'superadmin')
    )
  );

CREATE POLICY "Admins can update tasks" ON lesson_tasks 
  FOR UPDATE 
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('admin', 'owner', 'superadmin')
    )
  );

CREATE POLICY "Admins can delete tasks" ON lesson_tasks 
  FOR DELETE 
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('admin', 'owner', 'superadmin')
    )
  );