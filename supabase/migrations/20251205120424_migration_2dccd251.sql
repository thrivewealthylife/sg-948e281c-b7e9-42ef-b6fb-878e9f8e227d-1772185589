-- Add cover_image_url to pillars table
ALTER TABLE pillars ADD COLUMN IF NOT EXISTS cover_image_url TEXT;