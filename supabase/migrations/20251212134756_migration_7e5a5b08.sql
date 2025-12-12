-- Create generated_meditations table
CREATE TABLE IF NOT EXISTS generated_meditations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  need_type TEXT NOT NULL,
  time_of_day TEXT NOT NULL,
  script TEXT NOT NULL,
  audio_url TEXT,
  language TEXT DEFAULT 'en',
  generated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  metadata JSONB DEFAULT '{}'::jsonb
);

-- Enable RLS
ALTER TABLE generated_meditations ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can insert their own generated meditations" 
  ON generated_meditations FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view their own generated meditations" 
  ON generated_meditations FOR SELECT 
  USING (auth.uid() = user_id);

-- Create index for faster lookups
CREATE INDEX idx_generated_meditations_user_created ON generated_meditations(user_id, generated_at DESC);