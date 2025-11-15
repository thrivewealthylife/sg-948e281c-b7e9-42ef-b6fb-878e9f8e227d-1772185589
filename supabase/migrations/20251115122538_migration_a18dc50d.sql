-- Fix RLS policies for lesson_tasks table
DROP POLICY IF EXISTS "Admins can manage all tasks" ON lesson_tasks;
DROP POLICY IF EXISTS "Admins can manage tasks" ON lesson_tasks;
DROP POLICY IF EXISTS "Admins can view all tasks" ON lesson_tasks;
DROP POLICY IF EXISTS "Admins have full access to tasks" ON lesson_tasks;
DROP POLICY IF EXISTS "Users can view tasks" ON lesson_tasks;
DROP POLICY IF EXISTS "Users can view tasks of published courses" ON lesson_tasks;
DROP POLICY IF EXISTS "Users can view tasks of published lessons" ON lesson_tasks;

ALTER TABLE lesson_tasks ENABLE ROW LEVEL SECURITY;

-- Admins have full access
CREATE POLICY "Admins have full access to tasks"
  ON lesson_tasks
  FOR ALL
  TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

-- Users can view tasks of published courses
CREATE POLICY "Users can view published course tasks"
  ON lesson_tasks
  FOR SELECT
  TO authenticated
  USING (
    is_admin() OR
    EXISTS (
      SELECT 1
      FROM course_lessons cl
      JOIN course_modules cm ON cm.id = cl.module_id
      JOIN courses c ON c.id = cm.course_id
      WHERE cl.id = lesson_tasks.lesson_id
      AND c.is_published = true
    )
  );