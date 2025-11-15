-- Create new RLS policies for lesson_tasks table
ALTER TABLE lesson_tasks ENABLE ROW LEVEL SECURITY;

-- Admins can manage all tasks
CREATE POLICY "Admins can manage tasks" ON lesson_tasks
  FOR ALL
  USING (is_admin())
  WITH CHECK (is_admin());

-- Users can view tasks of published lessons
CREATE POLICY "Users can view tasks" ON lesson_tasks
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM course_lessons
      JOIN course_modules ON course_modules.id = course_lessons.module_id
      JOIN courses ON courses.id = course_modules.course_id
      WHERE course_lessons.id = lesson_tasks.lesson_id
      AND courses.is_published = true
    )
  );