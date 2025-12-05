-- Create transformation_journeys table with cover images
CREATE TABLE IF NOT EXISTS transformation_journeys (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL UNIQUE, -- System name (e.g., "DailyAlignment")
  title TEXT NOT NULL, -- Display title (e.g., "Daily Alignment")
  description TEXT NOT NULL,
  duration INTEGER NOT NULL, -- Duration in minutes
  icon TEXT, -- Icon name (e.g., "Sunrise")
  cover_image_url TEXT, -- Cover image for Mindvalley-style cards
  gradient TEXT, -- Fallback gradient (e.g., "from-secondary via-accent to-primary")
  tags TEXT[] DEFAULT '{}', -- Tags like ["Morning", "Daily"]
  recommended TEXT, -- When to use (e.g., "Every Morning")
  solves TEXT[] DEFAULT '{}', -- What it solves
  steps TEXT[] DEFAULT '{}', -- Journey steps
  is_active BOOLEAN DEFAULT true,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE transformation_journeys ENABLE ROW LEVEL SECURITY;

-- Public read, admin write policies
CREATE POLICY "Anyone can view active journeys" ON transformation_journeys 
  FOR SELECT USING (is_active = true);

CREATE POLICY "Admins can manage journeys" ON transformation_journeys 
  FOR ALL USING (auth.uid() IS NOT NULL);

-- Create index for faster queries
CREATE INDEX idx_transformation_journeys_active ON transformation_journeys(is_active, display_order);
CREATE INDEX idx_transformation_journeys_name ON transformation_journeys(name);

-- Insert default journeys from the existing hardcoded data
INSERT INTO transformation_journeys (name, title, description, duration, icon, gradient, tags, recommended, solves, steps, display_order) VALUES
('DailyAlignment', 'Daily Alignment', 'Start your day with clarity, calm, intention, and inner strength', 15, 'Sunrise', 'from-secondary via-accent to-primary', ARRAY['Morning', 'Daily'], 'Every Morning', ARRAY['Stress', 'Confusion', 'Lack of clarity', 'Low motivation', 'Emotional heaviness', 'Lack of focus'], ARRAY['Meditation', 'Affirmation', 'Innercise', 'Journal', 'Insight', 'Action'], 1),
('EmotionalReset', 'Emotional Reset', 'Shift negative emotions instantly - creates massive retention!', 8, 'Heart', 'from-primary via-accent to-secondary', ARRAY['Quick', 'High Impact'], 'Anytime You Feel Stuck', ARRAY['Anxiety', 'Anger', 'Sadness', 'Overwhelm', 'Overthinking', 'Emotional blocks'], ARRAY['Check Emotion', 'Calming Breath', 'Innercise', 'Reframe', 'Insight', 'Anchor'], 2),
('MentalClarity', 'Mental Clarity', 'Remove mental fog and make confident decisions', 10, 'Brain', 'from-accent via-primary to-secondary', ARRAY['Decision-Making', 'Focus'], 'When Feeling Stuck', ARRAY['Indecision', 'Procrastination', 'Confusion', 'Stuckness', 'Overthinking', 'Fear of action'], ARRAY['Scan', 'Thought Reframe', 'Clarity Innercise', 'Micro-Visualization', 'Action Step'], 3),
('WealthAlignment', 'Wealth Alignment', 'Transform your money mindset and attract abundance', 12, 'DollarSign', 'from-secondary via-primary to-accent', ARRAY['Money', 'Abundance'], 'Daily or Weekly', ARRAY['Scarcity thinking', 'Fear of money', 'Money blocks', 'Lack of opportunity mindset', 'Lack of direction'], ARRAY['Belief Scan', 'Reframe', 'Daily Money Action', 'Opportunity Lens', 'Anchor'], 4),
('NightReset', 'Night Reset', 'Release the day and sleep with deep peace', 10, 'Moon', 'from-primary via-secondary to-accent', ARRAY['Evening', 'Sleep'], 'Every Night', ARRAY['Stress', 'Overthinking at night', 'Heaviness', 'Insomnia', 'Unresolved thoughts'], ARRAY['Breathing', 'Letting Go Innercise', 'Reflection', 'Gratitude', 'Sleep Affirmation'], 5),
('QuantumAlignment', 'Quantum Alignment', 'Advanced manifestation - align with your highest vibration', 15, 'Sparkles', 'from-accent via-secondary to-primary', ARRAY['Advanced', 'Manifestation'], 'For Advanced Users', ARRAY['Limiting identity', 'Weak manifestation', 'Misalignment', 'Low vibrational states', 'Lack of belief'], ARRAY['State Shift', 'Visualization', 'Identity Innercise', 'Emotion Elevation', 'Gratitude', 'Anchor'], 6)
ON CONFLICT (name) DO NOTHING;