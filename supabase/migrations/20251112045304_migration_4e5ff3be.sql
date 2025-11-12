-- Create gratitude_entries table (simplified, no content_library dependency)
CREATE TABLE IF NOT EXISTS gratitude_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  entry_text TEXT NOT NULL,
  mood VARCHAR(50),
  tags TEXT[],
  is_favorite BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE gratitude_entries ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view their own gratitude entries" 
  ON gratitude_entries FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own gratitude entries" 
  ON gratitude_entries FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own gratitude entries" 
  ON gratitude_entries FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own gratitude entries" 
  ON gratitude_entries FOR DELETE 
  USING (auth.uid() = user_id);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_gratitude_entries_user_id ON gratitude_entries(user_id);
CREATE INDEX IF NOT EXISTS idx_gratitude_entries_created_at ON gratitude_entries(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_gratitude_entries_mood ON gratitude_entries(mood);
CREATE INDEX IF NOT EXISTS idx_gratitude_entries_is_favorite ON gratitude_entries(is_favorite);