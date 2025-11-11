-- Drop old affirmation_favorites table (category-based)
DROP TABLE IF EXISTS affirmation_favorites CASCADE;

-- Create new affirmation_favorites table (individual affirmation-based)
CREATE TABLE affirmation_favorites (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  affirmation_id UUID NOT NULL REFERENCES affirmation_library(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, affirmation_id)
);

-- Enable RLS
ALTER TABLE affirmation_favorites ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view their own favorites"
  ON affirmation_favorites FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own favorites"
  ON affirmation_favorites FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own favorites"
  ON affirmation_favorites FOR DELETE
  USING (auth.uid() = user_id);

-- Create indexes for performance
CREATE INDEX idx_affirmation_favorites_user ON affirmation_favorites(user_id);
CREATE INDEX idx_affirmation_favorites_affirmation ON affirmation_favorites(affirmation_id);

-- Add has_audio field to affirmation_library for audio guidance indication
ALTER TABLE affirmation_library ADD COLUMN IF NOT EXISTS has_audio BOOLEAN DEFAULT FALSE;
ALTER TABLE affirmation_library ADD COLUMN IF NOT EXISTS audio_url TEXT;