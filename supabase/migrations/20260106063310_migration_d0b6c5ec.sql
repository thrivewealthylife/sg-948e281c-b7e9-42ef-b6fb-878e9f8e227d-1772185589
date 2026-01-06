-- Create RLS policy to allow users to update messages in their sessions
CREATE POLICY "Users can update messages in their sessions"
ON ai_coach_messages
FOR UPDATE
USING (
  EXISTS (
    SELECT 1
    FROM ai_coach_sessions
    WHERE ai_coach_sessions.id = ai_coach_messages.session_id
    AND ai_coach_sessions.user_id = auth.uid()
  )
);