-- Fix RLS policies for course_modules table
DROP POLICY IF EXISTS "Admins can manage all modules" ON course_modules;
DROP POLICY IF EXISTS "Admins can manage modules" ON course_modules;
DROP POLICY IF EXISTS "Admins can view all modules" ON course_modules;
DROP POLICY IF EXISTS "Users can view modules" ON course_modules;
DROP POLICY IF EXISTS "Users can view modules of published courses" ON course_modules;

ALTER TABLE course_modules ENABLE ROW LEVEL SECURITY;

-- Admins have full access
CREATE POLICY "Admins have full access to modules"
  ON course_modules
  FOR ALL
  TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

-- Users can view modules of published courses
CREATE POLICY "Users can view published course modules"
  ON course_modules
  FOR SELECT
  TO authenticated
  USING (
    is_admin() OR
    EXISTS (
      SELECT 1 FROM courses
      WHERE courses.id = course_modules.course_id
      AND courses.is_published = true
    )
  );