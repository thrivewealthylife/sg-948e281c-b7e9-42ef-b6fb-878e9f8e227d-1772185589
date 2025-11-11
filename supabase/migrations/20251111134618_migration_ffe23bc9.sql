-- Add image_url column to all content library tables

-- Add to meditation_library
ALTER TABLE meditation_library 
ADD COLUMN IF NOT EXISTS image_url TEXT;

-- Add to affirmation_library
ALTER TABLE affirmation_library 
ADD COLUMN IF NOT EXISTS image_url TEXT;

-- Add to quick_fix_library
ALTER TABLE quick_fix_library 
ADD COLUMN IF NOT EXISTS image_url TEXT;

-- Add to visualization_library
ALTER TABLE visualization_library 
ADD COLUMN IF NOT EXISTS image_url TEXT;

-- Add to gratitude_library
ALTER TABLE gratitude_library 
ADD COLUMN IF NOT EXISTS image_url TEXT;

-- Add comments for documentation
COMMENT ON COLUMN meditation_library.image_url IS 'Cover image URL for meditation session';
COMMENT ON COLUMN affirmation_library.image_url IS 'Cover image URL for affirmation card';
COMMENT ON COLUMN quick_fix_library.image_url IS 'Cover image URL for quick fix tool';
COMMENT ON COLUMN visualization_library.image_url IS 'Cover image URL for visualization session';
COMMENT ON COLUMN gratitude_library.image_url IS 'Cover image URL for gratitude prompt';