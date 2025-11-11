-- Create meditation_favorites table
CREATE TABLE IF NOT EXISTS meditation_favorites (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  meditation_id UUID NOT NULL REFERENCES meditation_library(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, meditation_id)
);

-- Enable RLS
ALTER TABLE meditation_favorites ENABLE ROW LEVEL SECURITY;

-- Create CRUD policies
CREATE POLICY "Users can view their own meditation favorites" 
  ON meditation_favorites FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own meditation favorites" 
  ON meditation_favorites FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own meditation favorites" 
  ON meditation_favorites FOR DELETE 
  USING (auth.uid() = user_id);

-- Create gratitude_favorites table
CREATE TABLE IF NOT EXISTS gratitude_favorites (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  gratitude_id UUID NOT NULL REFERENCES gratitude_library(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, gratitude_id)
);

-- Enable RLS
ALTER TABLE gratitude_favorites ENABLE ROW LEVEL SECURITY;

-- Create CRUD policies
CREATE POLICY "Users can view their own gratitude favorites" 
  ON gratitude_favorites FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own gratitude favorites" 
  ON gratitude_favorites FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own gratitude favorites" 
  ON gratitude_favorites FOR DELETE 
  USING (auth.uid() = user_id);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_meditation_favorites_user_id ON meditation_favorites(user_id);
CREATE INDEX IF NOT EXISTS idx_meditation_favorites_meditation_id ON meditation_favorites(meditation_id);
CREATE INDEX IF NOT EXISTS idx_gratitude_favorites_user_id ON gratitude_favorites(user_id);
CREATE INDEX IF NOT EXISTS idx_gratitude_favorites_gratitude_id ON gratitude_favorites(gratitude_id);