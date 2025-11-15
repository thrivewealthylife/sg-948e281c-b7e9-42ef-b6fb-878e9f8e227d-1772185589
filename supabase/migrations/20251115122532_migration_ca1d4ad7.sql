-- Fix RLS policies for course_lessons table
DROP POLICY IF EXISTS "Admins can manage all lessons" ON course_lessons;
DROP POLICY IF EXISTS "Admins can manage lessons" ON course_lessons;
DROP POLICY IF EXISTS "Admins can view all lessons" ON course_lessons;
DROP POLICY IF EXISTS "Users can view lessons" ON course_lessons;
DROP POLICY IF EXISTS "Users can view lessons of published courses" ON course_lessons;

ALTER TABLE course_lessons ENABLE ROW LEVEL SECURITY;

-- Admins have full access
CREATE POLICY "Admins have full access to lessons"
  ON course_lessons
  FOR ALL
  TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

-- Users can view lessons of published courses
CREATE POLICY "Users can view published course lessons"
  ON course_lessons
  FOR SELECT
  TO authenticated
  USING (
    is_admin() OR
    EXISTS (
      SELECT 1
      FROM course_modules cm
      JOIN courses c ON c.id = cm.course_id
      WHERE cm.id = course_lessons.module_id
      AND c.is_published = true
    )
  );