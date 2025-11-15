-- Drop ALL existing policies on lesson_tasks table
DROP POLICY IF EXISTS "Admins can manage all records" ON lesson_tasks;
DROP POLICY IF EXISTS "Admins can insert tasks" ON lesson_tasks;
DROP POLICY IF EXISTS "Admins can update tasks" ON lesson_tasks;
DROP POLICY IF EXISTS "Admins can delete tasks" ON lesson_tasks;
DROP POLICY IF EXISTS "Users can view their own records" ON lesson_tasks;
DROP POLICY IF EXISTS "Users can insert their own records" ON lesson_tasks;
DROP POLICY IF EXISTS "Users can update their own records" ON lesson_tasks;
DROP POLICY IF EXISTS "Users can delete their own records" ON lesson_tasks;
DROP POLICY IF EXISTS "Anyone can view tasks" ON lesson_tasks;
DROP POLICY IF EXISTS "Users can insert tasks" ON lesson_tasks;
DROP POLICY IF EXISTS "Users can update tasks" ON lesson_tasks;
DROP POLICY IF EXISTS "Users can delete tasks" ON lesson_tasks;