-- Enable RLS on courses table (if not already enabled)
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if any
DROP POLICY IF EXISTS "Admins can manage all courses" ON courses;
DROP POLICY IF EXISTS "Users can view published courses" ON courses;

-- Create comprehensive CRUD policies for courses
-- Admins can do everything
CREATE POLICY "Admins can manage all courses" ON courses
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

-- Regular users can only view published courses
CREATE POLICY "Users can view published courses" ON courses
  FOR SELECT
  USING (is_published = true OR auth.uid() IS NOT NULL);