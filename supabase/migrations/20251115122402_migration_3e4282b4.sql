-- Create new RLS policies for course_lessons table
ALTER TABLE course_lessons ENABLE ROW LEVEL SECURITY;

-- Admins can manage all lessons
CREATE POLICY "Admins can manage lessons" ON course_lessons
  FOR ALL
  USING (is_admin())
  WITH CHECK (is_admin());

-- Users can view lessons of published courses
CREATE POLICY "Users can view lessons" ON course_lessons
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM course_modules
      JOIN courses ON courses.id = course_modules.course_id
      WHERE course_modules.id = course_lessons.module_id
      AND courses.is_published = true
    )
  );