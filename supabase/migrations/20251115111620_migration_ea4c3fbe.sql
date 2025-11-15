-- Add the is_published column to the courses table
ALTER TABLE courses
ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT FALSE;