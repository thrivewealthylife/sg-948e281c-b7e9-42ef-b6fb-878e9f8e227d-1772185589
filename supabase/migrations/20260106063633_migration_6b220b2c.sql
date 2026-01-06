-- Drop the policy I just created and recreate it with correct logic
DROP POLICY IF EXISTS "Users can update messages in their sessions" ON ai_coach_messages;

CREATE POLICY "Users can update messages in their sessions" 
ON ai_coach_messages
FOR UPDATE
USING (
  -- User can update their own messages directly
  user_id = auth.uid()
  OR
  -- OR user can update messages in their sessions
  EXISTS (
    SELECT 1 
    FROM ai_coach_sessions 
    WHERE ai_coach_sessions.id = ai_coach_messages.session_id
    AND ai_coach_sessions.user_id = auth.uid()
  )
);