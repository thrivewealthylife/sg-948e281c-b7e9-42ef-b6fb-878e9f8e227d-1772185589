-- Add translations column to transformation_journeys table
ALTER TABLE transformation_journeys 
ADD COLUMN IF NOT EXISTS translations JSONB DEFAULT '{}'::jsonb;

-- Create index for faster translation queries
CREATE INDEX IF NOT EXISTS idx_transformation_journeys_translations 
ON transformation_journeys USING gin(translations);

-- Add translations column to pillars table
ALTER TABLE pillars 
ADD COLUMN IF NOT EXISTS translations JSONB DEFAULT '{}'::jsonb;

-- Create index for faster translation queries  
CREATE INDEX IF NOT EXISTS idx_pillars_translations 
ON pillars USING gin(translations);

COMMENT ON COLUMN transformation_journeys.translations IS 'Translations in format: {"fr": {"title": "...", "description": "...", "solves": [...], "steps": [...]}, "es": {...}, "ar": {...}}';
COMMENT ON COLUMN pillars.translations IS 'Translations in format: {"fr": {"name": "...", "description": "..."}, "es": {...}, "ar": {...}}';