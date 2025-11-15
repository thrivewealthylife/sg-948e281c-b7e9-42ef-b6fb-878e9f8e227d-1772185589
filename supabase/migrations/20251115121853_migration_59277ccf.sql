-- Enable RLS on course_modules table
ALTER TABLE course_modules ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if any
DROP POLICY IF EXISTS "Admins can manage all modules" ON course_modules;
DROP POLICY IF EXISTS "Users can view modules of published courses" ON course_modules;

-- Create CRUD policies for course_modules
CREATE POLICY "Admins can manage all modules" ON course_modules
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

-- Users can view modules of published courses
CREATE POLICY "Users can view modules of published courses" ON course_modules
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM courses
      WHERE courses.id = course_modules.course_id
      AND courses.is_published = true
    )
  );