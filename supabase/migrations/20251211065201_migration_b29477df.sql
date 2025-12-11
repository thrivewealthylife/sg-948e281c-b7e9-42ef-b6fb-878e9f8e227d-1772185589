-- Add translations column to pipelines table
ALTER TABLE pipelines 
ADD COLUMN IF NOT EXISTS translations jsonb DEFAULT '{}'::jsonb;

-- Add translations column to courses table
ALTER TABLE courses 
ADD COLUMN IF NOT EXISTS translations jsonb DEFAULT '{}'::jsonb;

-- Add translations column to course_modules table
ALTER TABLE course_modules 
ADD COLUMN IF NOT EXISTS translations jsonb DEFAULT '{}'::jsonb;

-- Add translations column to course_lessons table
ALTER TABLE course_lessons 
ADD COLUMN IF NOT EXISTS translations jsonb DEFAULT '{}'::jsonb;

COMMENT ON COLUMN pipelines.translations IS 'Multi-language translations in format: {"fr": {"name": "...", "description": "...", "steps": [...]}}';
COMMENT ON COLUMN courses.translations IS 'Multi-language translations in format: {"fr": {"title": "...", "description": "..."}}';
COMMENT ON COLUMN course_modules.translations IS 'Multi-language translations in format: {"fr": {"title": "...", "description": "..."}}';
COMMENT ON COLUMN course_lessons.translations IS 'Multi-language translations in format: {"fr": {"title": "...", "subtitle": "...", "description": "...", "content": "...", "journal_prompt": "..."}}';