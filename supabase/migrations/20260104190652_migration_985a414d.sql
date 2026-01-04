-- 1. Create the new sessions table first
CREATE TABLE IF NOT EXISTS ai_coach_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  session_type TEXT NOT NULL CHECK (session_type IN ('text', 'voice')),
  title TEXT,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ended_at TIMESTAMPTZ,
  duration_seconds INTEGER,
  language TEXT DEFAULT 'en',
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Create indexes
CREATE INDEX IF NOT EXISTS idx_ai_coach_sessions_user_id ON ai_coach_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_coach_sessions_started_at ON ai_coach_sessions(started_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_coach_sessions_session_type ON ai_coach_sessions(session_type);

-- 3. Enable RLS
ALTER TABLE ai_coach_sessions ENABLE ROW LEVEL SECURITY;

-- 4. Create Policies (dropping first to avoid duplicates)
DROP POLICY IF EXISTS "Users can view their own sessions" ON ai_coach_sessions;
CREATE POLICY "Users can view their own sessions" ON ai_coach_sessions FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create their own sessions" ON ai_coach_sessions;
CREATE POLICY "Users can create their own sessions" ON ai_coach_sessions FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own sessions" ON ai_coach_sessions;
CREATE POLICY "Users can update their own sessions" ON ai_coach_sessions FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own sessions" ON ai_coach_sessions;
CREATE POLICY "Users can delete their own sessions" ON ai_coach_sessions FOR DELETE USING (auth.uid() = user_id);