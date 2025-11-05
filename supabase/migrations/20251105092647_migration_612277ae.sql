-- Create content library tables with proper structure and RLS

-- 1. Meditation library
CREATE TABLE IF NOT EXISTS meditation_library (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  description TEXT,
  duration TEXT NOT NULL,
  category TEXT NOT NULL,
  audio_url TEXT,
  image_url TEXT,
  is_active BOOLEAN DEFAULT true,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Affirmation library
CREATE TABLE IF NOT EXISTS affirmation_library (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  category TEXT NOT NULL,
  image_url TEXT,
  is_active BOOLEAN DEFAULT true,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Gratitude prompts library
CREATE TABLE IF NOT EXISTS gratitude_library (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  prompt TEXT NOT NULL,
  category TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Visualization library
CREATE TABLE IF NOT EXISTS visualization_library (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  duration TEXT NOT NULL,
  category TEXT NOT NULL,
  video_url TEXT,
  image_url TEXT,
  icon_name TEXT,
  color_gradient TEXT,
  is_active BOOLEAN DEFAULT true,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Quick Fix tools library
CREATE TABLE IF NOT EXISTS quick_fix_library (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  duration TEXT NOT NULL,
  category TEXT NOT NULL,
  icon_name TEXT,
  color_gradient TEXT,
  content_type TEXT,
  content_data JSONB,
  is_active BOOLEAN DEFAULT true,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on all tables
ALTER TABLE meditation_library ENABLE ROW LEVEL SECURITY;
ALTER TABLE affirmation_library ENABLE ROW LEVEL SECURITY;
ALTER TABLE gratitude_library ENABLE ROW LEVEL SECURITY;
ALTER TABLE visualization_library ENABLE ROW LEVEL SECURITY;
ALTER TABLE quick_fix_library ENABLE ROW LEVEL SECURITY;

-- Public read access for all users
CREATE POLICY "Anyone can view active meditation" ON meditation_library FOR SELECT USING (is_active = true);
CREATE POLICY "Anyone can view active affirmation" ON affirmation_library FOR SELECT USING (is_active = true);
CREATE POLICY "Anyone can view active gratitude" ON gratitude_library FOR SELECT USING (is_active = true);
CREATE POLICY "Anyone can view active visualization" ON visualization_library FOR SELECT USING (is_active = true);
CREATE POLICY "Anyone can view active quick_fix" ON quick_fix_library FOR SELECT USING (is_active = true);

-- Admin access for authenticated users
CREATE POLICY "Authenticated users can manage meditation" ON meditation_library FOR ALL USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated users can manage affirmation" ON affirmation_library FOR ALL USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated users can manage gratitude" ON gratitude_library FOR ALL USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated users can manage visualization" ON visualization_library FOR ALL USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated users can manage quick_fix" ON quick_fix_library FOR ALL USING (auth.uid() IS NOT NULL);

-- Insert sample data for meditation
INSERT INTO meditation_library (title, description, duration, category, display_order) VALUES
('Morning Calm', 'Start your day with peaceful meditation', 'Under 5 min', 'morning', 1),
('Stress Relief', 'Release tension and find inner peace', 'Under 10 min', 'stress', 2),
('Deep Relaxation', 'Profound meditation for complete relaxation', 'Under 20 min', 'relaxation', 3);

-- Insert sample data for affirmations
INSERT INTO affirmation_library (title, content, category, display_order) VALUES
('Love & Self-Worth', 'I am worthy of love and respect. I embrace my unique qualities and celebrate who I am.', 'love', 1),
('Success & Abundance', 'I attract success and abundance in all areas of my life. Opportunities flow to me effortlessly.', 'success', 2),
('Inner Peace', 'I am at peace with myself and the world around me. I choose calmness in every situation.', 'peace', 3),
('Confidence & Power', 'I am confident, capable, and strong. I trust in my abilities and embrace challenges.', 'confidence', 4);

-- Insert sample data for quick fix tools
INSERT INTO quick_fix_library (title, description, duration, category, icon_name, color_gradient, content_type, display_order) VALUES
('Box Breathing', 'Calm your mind with 4-4-4-4 breathing technique', '2 min', 'breathing', 'Wind', 'from-blue-400 to-cyan-500', 'breathing', 1),
('Quick Energy Boost', 'Rapid technique to increase your energy and focus', '3 min', 'energy', 'Zap', 'from-yellow-400 to-orange-500', 'energy', 2),
('Stress Release', 'Fast emotional release for immediate relief', '5 min', 'stress', 'Heart', 'from-purple-400 to-pink-500', 'emotional', 3),
('Focus Reset', 'Clear your mind and sharpen your concentration', '4 min', 'focus', 'Target', 'from-green-400 to-emerald-500', 'focus', 4);

-- Insert sample data for visualization
INSERT INTO visualization_library (title, description, duration, category, icon_name, color_gradient, display_order) VALUES
('Success Visualization', 'Visualize your goals and see yourself achieving them', '10 min', 'success', 'Star', 'from-yellow-400 to-amber-500', 1),
('Peaceful Mountain', 'Find inner peace in a serene mountain setting', '15 min', 'peace', 'Mountain', 'from-blue-400 to-cyan-500', 2),
('Loving Energy', 'Connect with universal love and compassion', '12 min', 'love', 'Heart', 'from-pink-400 to-rose-500', 3),
('Manifestation Journey', 'Attract abundance and manifest your desires', '20 min', 'manifestation', 'Sparkles', 'from-purple-400 to-pink-500', 4);

-- Insert sample data for gratitude
INSERT INTO gratitude_library (prompt, category, display_order) VALUES
('What made you smile today?', 'daily', 1),
('Who are you grateful for in your life?', 'relationships', 2),
('What personal strength are you thankful for?', 'personal', 3),
('What opportunity are you grateful for today?', 'opportunities', 4);