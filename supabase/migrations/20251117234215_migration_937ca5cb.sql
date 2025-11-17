-- Add missing metadata column to ai_coaching_sessions table
ALTER TABLE ai_coaching_sessions 
ADD COLUMN IF NOT EXISTS metadata jsonb DEFAULT '{}'::jsonb;

-- Add index for better query performance
CREATE INDEX IF NOT EXISTS idx_ai_coaching_sessions_user_id 
ON ai_coaching_sessions(user_id);

-- Add index on session_date for time-based queries
CREATE INDEX IF NOT EXISTS idx_ai_coaching_sessions_session_date 
ON ai_coaching_sessions(session_date);