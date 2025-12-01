-- Create user_mood_logs table to track mood selections
CREATE TABLE IF NOT EXISTS user_mood_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  mood TEXT NOT NULL CHECK (mood IN ('energized', 'stressed', 'tired', 'anxious', 'grateful', 'focused', 'overwhelmed', 'peaceful')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_user_mood_logs_user_id ON user_mood_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_user_mood_logs_created_at ON user_mood_logs(created_at DESC);

-- Enable RLS
ALTER TABLE user_mood_logs ENABLE ROW LEVEL SECURITY;

-- Create CRUD policies
CREATE POLICY "Users can view their own mood logs" ON user_mood_logs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own mood logs" ON user_mood_logs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own mood logs" ON user_mood_logs FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own mood logs" ON user_mood_logs FOR DELETE USING (auth.uid() = user_id);

-- Create user_journey_sessions table to track transformation journeys
CREATE TABLE IF NOT EXISTS user_journey_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  journey_name TEXT NOT NULL,
  journey_title TEXT NOT NULL,
  started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at TIMESTAMP WITH TIME ZONE,
  duration_minutes INTEGER,
  mood_before TEXT CHECK (mood_before IN ('energized', 'stressed', 'tired', 'anxious', 'grateful', 'focused', 'overwhelmed', 'peaceful')),
  mood_after TEXT CHECK (mood_after IN ('energized', 'stressed', 'tired', 'anxious', 'grateful', 'focused', 'overwhelmed', 'peaceful')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_user_journey_sessions_user_id ON user_journey_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_journey_sessions_journey_name ON user_journey_sessions(journey_name);
CREATE INDEX IF NOT EXISTS idx_user_journey_sessions_started_at ON user_journey_sessions(started_at DESC);

-- Enable RLS
ALTER TABLE user_journey_sessions ENABLE ROW LEVEL SECURITY;

-- Create CRUD policies
CREATE POLICY "Users can view their own journey sessions" ON user_journey_sessions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own journey sessions" ON user_journey_sessions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own journey sessions" ON user_journey_sessions FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own journey sessions" ON user_journey_sessions FOR DELETE USING (auth.uid() = user_id);