-- Add content and journal prompt columns to the lessons table
ALTER TABLE course_lessons
ADD COLUMN IF NOT EXISTS content TEXT,
ADD COLUMN IF NOT EXISTS journal_prompt TEXT;