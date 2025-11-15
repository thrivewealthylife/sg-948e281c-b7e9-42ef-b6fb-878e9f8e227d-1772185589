-- Fix lesson_tasks policies
DROP POLICY IF EXISTS "Admins can manage all records" ON lesson_tasks;
DROP POLICY IF EXISTS "Users can view published records" ON lesson_tasks;

-- Admins have full access
CREATE POLICY "Admins have full access to tasks"
ON lesson_tasks
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role IN ('admin', 'owner', 'superadmin')
  )
);

-- Users can view tasks of lessons in published courses
CREATE POLICY "Users can view tasks of published courses"
ON lesson_tasks
FOR SELECT
USING (
  auth.uid() IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM course_lessons cl
    INNER JOIN course_modules cm ON cm.id = cl.module_id
    INNER JOIN courses c ON c.id = cm.course_id
    WHERE cl.id = lesson_tasks.lesson_id
    AND c.is_published = true
  )
);