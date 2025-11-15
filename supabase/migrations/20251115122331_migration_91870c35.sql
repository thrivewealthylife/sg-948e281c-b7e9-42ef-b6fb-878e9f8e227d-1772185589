-- Drop ALL existing policies on course_modules table
DROP POLICY IF EXISTS "Admins can manage all records" ON course_modules;
DROP POLICY IF EXISTS "Admins can insert modules" ON course_modules;
DROP POLICY IF EXISTS "Admins can update modules" ON course_modules;
DROP POLICY IF EXISTS "Admins can delete modules" ON course_modules;
DROP POLICY IF EXISTS "Users can view their own records" ON course_modules;
DROP POLICY IF EXISTS "Users can insert their own records" ON course_modules;
DROP POLICY IF EXISTS "Users can update their own records" ON course_modules;
DROP POLICY IF EXISTS "Users can delete their own records" ON course_modules;
DROP POLICY IF EXISTS "Anyone can view modules" ON course_modules;
DROP POLICY IF EXISTS "Users can insert modules" ON course_modules;
DROP POLICY IF EXISTS "Users can update modules" ON course_modules;
DROP POLICY IF EXISTS "Users can delete modules" ON course_modules;