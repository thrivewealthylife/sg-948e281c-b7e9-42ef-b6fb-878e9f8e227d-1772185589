-- Drop ALL existing policies on courses table to start fresh
DROP POLICY IF EXISTS "Admins can manage all records" ON courses;
DROP POLICY IF EXISTS "Admins can insert courses" ON courses;
DROP POLICY IF EXISTS "Admins can update courses" ON courses;
DROP POLICY IF EXISTS "Admins can delete courses" ON courses;
DROP POLICY IF EXISTS "Users can view their own records" ON courses;
DROP POLICY IF EXISTS "Users can insert their own records" ON courses;
DROP POLICY IF EXISTS "Users can update their own records" ON courses;
DROP POLICY IF EXISTS "Users can delete their own records" ON courses;
DROP POLICY IF EXISTS "Anyone can view published courses" ON courses;
DROP POLICY IF EXISTS "Users can insert courses" ON courses;
DROP POLICY IF EXISTS "Users can update courses" ON courses;
DROP POLICY IF EXISTS "Users can delete courses" ON courses;