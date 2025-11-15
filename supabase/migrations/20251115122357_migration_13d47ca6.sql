-- Create new RLS policies for course_modules table
ALTER TABLE course_modules ENABLE ROW LEVEL SECURITY;

-- Admins can manage all modules
CREATE POLICY "Admins can manage modules" ON course_modules
  FOR ALL
  USING (is_admin())
  WITH CHECK (is_admin());

-- Users can view modules of published courses
CREATE POLICY "Users can view modules" ON course_modules
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM courses
      WHERE courses.id = course_modules.course_id
      AND courses.is_published = true
    )
  );