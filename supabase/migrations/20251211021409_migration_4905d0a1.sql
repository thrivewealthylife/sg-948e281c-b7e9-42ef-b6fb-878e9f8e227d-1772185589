-- Add metadata column to meditation_library table
ALTER TABLE meditation_library 
ADD COLUMN IF NOT EXISTS metadata jsonb DEFAULT '{}'::jsonb;

-- Add metadata column to affirmation_library table if needed
ALTER TABLE affirmation_library 
ADD COLUMN IF NOT EXISTS metadata jsonb DEFAULT '{}'::jsonb;

-- Add metadata column to gratitude_library table if needed
ALTER TABLE gratitude_library 
ADD COLUMN IF NOT EXISTS metadata jsonb DEFAULT '{}'::jsonb;

-- Add metadata column to visualization_library table if needed
ALTER TABLE visualization_library 
ADD COLUMN IF NOT EXISTS metadata jsonb DEFAULT '{}'::jsonb;

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_meditation_metadata ON meditation_library USING gin(metadata);
CREATE INDEX IF NOT EXISTS idx_affirmation_metadata ON affirmation_library USING gin(metadata);
CREATE INDEX IF NOT EXISTS idx_gratitude_metadata ON gratitude_library USING gin(metadata);
CREATE INDEX IF NOT EXISTS idx_visualization_metadata ON visualization_library USING gin(metadata);

-- Add comment explaining the metadata column purpose
COMMENT ON COLUMN meditation_library.metadata IS 'Stores additional metadata including translation status, AI-generated content flags, and other content management data';
COMMENT ON COLUMN affirmation_library.metadata IS 'Stores additional metadata including translation status, AI-generated content flags, and other content management data';
COMMENT ON COLUMN gratitude_library.metadata IS 'Stores additional metadata including translation status, AI-generated content flags, and other content management data';
COMMENT ON COLUMN visualization_library.metadata IS 'Stores additional metadata including translation status, AI-generated content flags, and other content management data';