-- Drop ALL existing policies on course_lessons table
DROP POLICY IF EXISTS "Admins can manage all records" ON course_lessons;
DROP POLICY IF EXISTS "Admins can insert lessons" ON course_lessons;
DROP POLICY IF EXISTS "Admins can update lessons" ON course_lessons;
DROP POLICY IF EXISTS "Admins can delete lessons" ON course_lessons;
DROP POLICY IF EXISTS "Users can view their own records" ON course_lessons;
DROP POLICY IF EXISTS "Users can insert their own records" ON course_lessons;
DROP POLICY IF EXISTS "Users can update their own records" ON course_lessons;
DROP POLICY IF EXISTS "Users can delete their own records" ON course_lessons;
DROP POLICY IF EXISTS "Anyone can view lessons" ON course_lessons;
DROP POLICY IF EXISTS "Users can insert lessons" ON course_lessons;
DROP POLICY IF EXISTS "Users can update lessons" ON course_lessons;
DROP POLICY IF EXISTS "Users can delete lessons" ON course_lessons;