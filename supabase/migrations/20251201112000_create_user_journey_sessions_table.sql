-- Create user_journey_sessions table
CREATE TABLE IF NOT EXISTS public.user_journey_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  journey_name TEXT NOT NULL,
  journey_title TEXT NOT NULL,
  started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at TIMESTAMP WITH TIME ZONE,
  duration_minutes INTEGER,
  mood_before TEXT,
  mood_after TEXT,
  current_step INTEGER DEFAULT 0,
  total_steps INTEGER DEFAULT 0,
  step_data JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.user_journey_sessions ENABLE ROW LEVEL SECURITY;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_user_journey_sessions_user_id 
  ON public.user_journey_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_journey_sessions_created_at 
  ON public.user_journey_sessions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_journey_sessions_journey_name 
  ON public.user_journey_sessions(journey_name);

-- RLS Policies
CREATE POLICY "Users can view their own journey sessions"
  ON public.user_journey_sessions
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own journey sessions"
  ON public.user_journey_sessions
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own journey sessions"
  ON public.user_journey_sessions
  FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own journey sessions"
  ON public.user_journey_sessions
  FOR DELETE
  USING (auth.uid() = user_id);

-- Add updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_user_journey_sessions_updated_at
  BEFORE UPDATE ON public.user_journey_sessions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
