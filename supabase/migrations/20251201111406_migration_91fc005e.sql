-- First, drop the table if it exists in any state
DROP TABLE IF EXISTS public.user_journey_sessions CASCADE;

-- Now create the table fresh
CREATE TABLE public.user_journey_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  journey_name TEXT NOT NULL,
  journey_title TEXT NOT NULL,
  started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at TIMESTAMP WITH TIME ZONE,
  duration_minutes INTEGER,
  mood_before TEXT,
  mood_after TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.user_journey_sessions ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view their own journey sessions"
  ON public.user_journey_sessions
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own journey sessions"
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

-- Create index for performance
CREATE INDEX idx_user_journey_sessions_user_id ON public.user_journey_sessions(user_id);
CREATE INDEX idx_user_journey_sessions_created_at ON public.user_journey_sessions(created_at DESC);