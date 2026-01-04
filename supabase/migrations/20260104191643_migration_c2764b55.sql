-- 1. Enable RLS on sessions table
ALTER TABLE ai_coach_sessions ENABLE ROW LEVEL SECURITY;

-- 2. Drop existing policies to ensure clean slate (avoid duplicates)
DROP POLICY IF EXISTS "Users can view their own sessions" ON ai_coach_sessions;
DROP POLICY IF EXISTS "Users can insert their own sessions" ON ai_coach_sessions;
DROP POLICY IF EXISTS "Users can update their own sessions" ON ai_coach_sessions;
DROP POLICY IF EXISTS "Users can delete their own sessions" ON ai_coach_sessions;

-- 3. Create strict policies for Sessions
CREATE POLICY "Users can view their own sessions" 
ON ai_coach_sessions FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own sessions" 
ON ai_coach_sessions FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own sessions" 
ON ai_coach_sessions FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own sessions" 
ON ai_coach_sessions FOR DELETE 
USING (auth.uid() = user_id);

-- 4. Enable RLS on messages table
ALTER TABLE ai_coach_messages ENABLE ROW LEVEL SECURITY;

-- 5. Drop existing policies for messages
DROP POLICY IF EXISTS "Users can view messages from their sessions" ON ai_coach_messages;
DROP POLICY IF EXISTS "Users can insert messages to their sessions" ON ai_coach_messages;
DROP POLICY IF EXISTS "Users can update their own messages" ON ai_coach_messages;
DROP POLICY IF EXISTS "Users can delete their own messages" ON ai_coach_messages;

-- 6. Create strict policies for Messages
-- Using subquery to verify session ownership (more secure than just user_id check)
CREATE POLICY "Users can view messages from their sessions" 
ON ai_coach_messages FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM ai_coach_sessions 
    WHERE id = session_id 
    AND user_id = auth.uid()
  )
);

CREATE POLICY "Users can insert messages to their sessions" 
ON ai_coach_messages FOR INSERT 
WITH CHECK (
  EXISTS (
    SELECT 1 FROM ai_coach_sessions 
    WHERE id = session_id 
    AND user_id = auth.uid()
  )
);