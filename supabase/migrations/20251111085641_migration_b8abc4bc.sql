-- Create affirmation_reviews table
CREATE TABLE IF NOT EXISTS affirmation_reviews (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  affirmation_category TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  review_text TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, affirmation_category)
);

-- Enable RLS
ALTER TABLE affirmation_reviews ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Anyone can view reviews" ON affirmation_reviews FOR SELECT USING (true);
CREATE POLICY "Users can insert their own reviews" ON affirmation_reviews FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own reviews" ON affirmation_reviews FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own reviews" ON affirmation_reviews FOR DELETE USING (auth.uid() = user_id);

-- Create affirmation_favorites table
CREATE TABLE IF NOT EXISTS affirmation_favorites (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  affirmation_category TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, affirmation_category)
);

-- Enable RLS
ALTER TABLE affirmation_favorites ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view their own favorites" ON affirmation_favorites FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own favorites" ON affirmation_favorites FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their own favorites" ON affirmation_favorites FOR DELETE USING (auth.uid() = user_id);

-- Create indexes for better performance
CREATE INDEX idx_affirmation_reviews_category ON affirmation_reviews(affirmation_category);
CREATE INDEX idx_affirmation_reviews_user ON affirmation_reviews(user_id);
CREATE INDEX idx_affirmation_favorites_category ON affirmation_favorites(affirmation_category);
CREATE INDEX idx_affirmation_favorites_user ON affirmation_favorites(user_id);