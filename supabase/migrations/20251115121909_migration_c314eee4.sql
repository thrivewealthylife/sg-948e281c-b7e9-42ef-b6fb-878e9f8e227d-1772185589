-- Enable RLS on lesson_tasks table
ALTER TABLE lesson_tasks ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if any
DROP POLICY IF EXISTS "Admins can manage all tasks" ON lesson_tasks;
DROP POLICY IF EXISTS "Users can view tasks of published lessons" ON lesson_tasks;

-- Create CRUD policies for lesson_tasks
CREATE POLICY "Admins can manage all tasks" ON lesson_tasks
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

-- Users can view tasks of published lessons
CREATE POLICY "Users can view tasks of published lessons" ON lesson_tasks
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM course_lessons cl
      JOIN course_modules cm ON cm.id = cl.module_id
      JOIN courses c ON c.id = cm.course_id
      WHERE cl.id = lesson_tasks.lesson_id
      AND c.is_published = true
    )
  );