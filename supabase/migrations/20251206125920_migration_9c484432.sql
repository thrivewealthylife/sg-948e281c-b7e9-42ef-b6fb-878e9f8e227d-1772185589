-- Add multilingual support columns to content tables
ALTER TABLE meditation_library ADD COLUMN IF NOT EXISTS transcript TEXT;
ALTER TABLE meditation_library ADD COLUMN IF NOT EXISTS translations JSONB;

ALTER TABLE visualization_library ADD COLUMN IF NOT EXISTS transcript TEXT;
ALTER TABLE visualization_library ADD COLUMN IF NOT EXISTS translations JSONB;

ALTER TABLE gratitude_library ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE gratitude_library ADD COLUMN IF NOT EXISTS translations JSONB;

-- Create indexes for better performance on jsonb fields
CREATE INDEX IF NOT EXISTS idx_meditation_translations ON meditation_library USING gin(translations);
CREATE INDEX IF NOT EXISTS idx_visualization_translations ON visualization_library USING gin(translations);
CREATE INDEX IF NOT EXISTS idx_gratitude_translations ON gratitude_library USING gin(translations);