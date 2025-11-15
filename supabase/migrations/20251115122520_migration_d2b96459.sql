-- Now verify and recreate the RLS policies for courses table
-- Drop all existing policies first to start fresh
DROP POLICY IF EXISTS "Admins can manage all courses" ON courses;
DROP POLICY IF EXISTS "Admins can view all courses" ON courses;
DROP POLICY IF EXISTS "Admins have full access to courses" ON courses;
DROP POLICY IF EXISTS "Anyone can view courses" ON courses;
DROP POLICY IF EXISTS "Authenticated users can view published courses" ON courses;
DROP POLICY IF EXISTS "Users can view published courses" ON courses;

-- Enable RLS
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;

-- Create comprehensive RLS policies using the is_admin() function
-- Allow admins to do everything
CREATE POLICY "Admins have full access to courses"
  ON courses
  FOR ALL
  TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

-- Allow all authenticated users to view published courses
CREATE POLICY "Users can view published courses"
  ON courses
  FOR SELECT
  TO authenticated
  USING (is_published = true OR is_admin());