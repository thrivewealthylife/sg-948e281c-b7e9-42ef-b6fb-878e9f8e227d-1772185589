-- Enable RLS on course_lessons table
ALTER TABLE course_lessons ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if any
DROP POLICY IF EXISTS "Admins can manage all lessons" ON course_lessons;
DROP POLICY IF EXISTS "Users can view lessons of published courses" ON course_lessons;

-- Create CRUD policies for course_lessons
CREATE POLICY "Admins can manage all lessons" ON course_lessons
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'owner', 'superadmin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'owner', 'superadmin')
    )
  );

-- Users can view lessons of published courses
CREATE POLICY "Users can view lessons of published courses" ON course_lessons
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM course_modules cm
      JOIN courses c ON c.id = cm.course_id
      WHERE cm.id = course_lessons.module_id
      AND c.is_published = true
    )
  );