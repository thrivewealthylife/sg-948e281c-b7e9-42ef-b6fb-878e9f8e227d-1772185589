-- Add multilingual support columns to all content tables
-- Meditation Library (ensure columns exist)
ALTER TABLE meditation_library ADD COLUMN IF NOT EXISTS transcript TEXT;
ALTER TABLE meditation_library ADD COLUMN IF NOT EXISTS translations JSONB;

-- Visualization Library
ALTER TABLE visualization_library ADD COLUMN IF NOT EXISTS transcript TEXT;
ALTER TABLE visualization_library ADD COLUMN IF NOT EXISTS translations JSONB;

-- Gratitude Library
ALTER TABLE gratitude_library ADD COLUMN IF NOT EXISTS transcript TEXT;
ALTER TABLE gratitude_library ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE gratitude_library ADD COLUMN IF NOT EXISTS translations JSONB;