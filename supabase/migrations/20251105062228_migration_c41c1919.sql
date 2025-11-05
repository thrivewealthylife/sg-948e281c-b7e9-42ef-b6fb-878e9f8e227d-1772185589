-- Create pillars table to define the 6 pillars of wealth and fulfillment
CREATE TABLE IF NOT EXISTS pillars (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  icon TEXT NULL,
  order_index INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert the 6 pillars
INSERT INTO pillars (name, slug, description, order_index) VALUES
  ('Master Your Mind', 'master-mind', 'Develop mental clarity, focus, and control over your thoughts', 1),
  ('Energy Mastery', 'energy-mastery', 'Optimize your physical and energetic vitality', 2),
  ('Emotional Liberation', 'emotional-liberation', 'Release limiting emotions and cultivate emotional intelligence', 3),
  ('Belief Transformation', 'belief-transformation', 'Reprogram limiting beliefs and create empowering mindsets', 4),
  ('Vibrational Alignment', 'vibrational-alignment', 'Raise your frequency and align with abundance', 5),
  ('Manifestation Mastery', 'manifestation-mastery', 'Master the art of bringing your desires into reality', 6)
ON CONFLICT (slug) DO NOTHING;

-- Enable RLS
ALTER TABLE pillars ENABLE ROW LEVEL SECURITY;

-- Public read access for pillars
CREATE POLICY "Anyone can view pillars" ON pillars FOR SELECT USING (true);

-- Create user_goals table to store user's goals and focus areas
CREATE TABLE IF NOT EXISTS user_goals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  primary_focus_pillar_id UUID REFERENCES pillars(id),
  goals TEXT[] DEFAULT '{}',
  engagement_frequency TEXT NOT NULL DEFAULT 'daily',
  coaching_tone TEXT NOT NULL DEFAULT 'motivational',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE user_goals ENABLE ROW LEVEL SECURITY;

-- Create policies for user_goals
CREATE POLICY "Users can view their own goals" ON user_goals FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own goals" ON user_goals FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own goals" ON user_goals FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own goals" ON user_goals FOR DELETE USING (auth.uid() = user_id);

-- Create user_progress table to track progress across pillars
CREATE TABLE IF NOT EXISTS user_progress (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  pillar_id UUID NOT NULL REFERENCES pillars(id) ON DELETE CASCADE,
  current_level INTEGER DEFAULT 1,
  total_sessions_completed INTEGER DEFAULT 0,
  last_session_date TIMESTAMP WITH TIME ZONE,
  streak_count INTEGER DEFAULT 0,
  longest_streak INTEGER DEFAULT 0,
  milestones_achieved TEXT[] DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, pillar_id)
);

-- Enable RLS
ALTER TABLE user_progress ENABLE ROW LEVEL SECURITY;

-- Create policies for user_progress
CREATE POLICY "Users can view their own progress" ON user_progress FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own progress" ON user_progress FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own progress" ON user_progress FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own progress" ON user_progress FOR DELETE USING (auth.uid() = user_id);

-- Create daily_sessions table to track individual sessions
CREATE TABLE IF NOT EXISTS daily_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  pillar_id UUID NOT NULL REFERENCES pillars(id) ON DELETE CASCADE,
  session_type TEXT NOT NULL,
  duration_minutes INTEGER,
  completed BOOLEAN DEFAULT false,
  notes TEXT,
  mood_before TEXT,
  mood_after TEXT,
  session_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE daily_sessions ENABLE ROW LEVEL SECURITY;

-- Create policies for daily_sessions
CREATE POLICY "Users can view their own sessions" ON daily_sessions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own sessions" ON daily_sessions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own sessions" ON daily_sessions FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own sessions" ON daily_sessions FOR DELETE USING (auth.uid() = user_id);

-- Create ai_coaching_history table to store AI interactions
CREATE TABLE IF NOT EXISTS ai_coaching_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  message_type TEXT NOT NULL,
  user_message TEXT,
  ai_response TEXT,
  context_data JSONB DEFAULT '{}',
  session_id UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE ai_coaching_history ENABLE ROW LEVEL SECURITY;

-- Create policies for ai_coaching_history
CREATE POLICY "Users can view their own coaching history" ON ai_coaching_history FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own coaching history" ON ai_coaching_history FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Create crm_sync_log table to track NinjaPipe syncs
CREATE TABLE IF NOT EXISTS crm_sync_log (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sync_type TEXT NOT NULL,
  sync_data JSONB NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  error_message TEXT,
  synced_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE crm_sync_log ENABLE ROW LEVEL SECURITY;

-- Create policies for crm_sync_log
CREATE POLICY "Users can view their own sync logs" ON crm_sync_log FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own sync logs" ON crm_sync_log FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_user_goals_user_id ON user_goals(user_id);
CREATE INDEX IF NOT EXISTS idx_user_progress_user_id ON user_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_user_progress_pillar_id ON user_progress(pillar_id);
CREATE INDEX IF NOT EXISTS idx_daily_sessions_user_id ON daily_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_daily_sessions_session_date ON daily_sessions(session_date);
CREATE INDEX IF NOT EXISTS idx_ai_coaching_history_user_id ON ai_coaching_history(user_id);
CREATE INDEX IF NOT EXISTS idx_crm_sync_log_user_id ON crm_sync_log(user_id);