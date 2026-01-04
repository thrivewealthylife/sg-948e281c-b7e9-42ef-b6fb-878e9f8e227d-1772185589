-- 7. Update ai_coach_messages table structure
-- First add the column without constraint
ALTER TABLE ai_coach_messages ADD COLUMN IF NOT EXISTS session_id UUID;

-- 8. Migrate data: Copy thread_id to session_id (since we migrated threads 1:1 to sessions)
UPDATE ai_coach_messages 
SET session_id = thread_id 
WHERE session_id IS NULL AND thread_id IS NOT NULL;

-- 9. Add Foreign Key Constraint (now that data matches)
-- We need to ensure all session_ids exist in ai_coach_sessions first
DELETE FROM ai_coach_messages WHERE session_id IS NOT NULL AND session_id NOT IN (SELECT id FROM ai_coach_sessions);

ALTER TABLE ai_coach_messages 
  ADD CONSTRAINT ai_coach_messages_session_id_fkey 
  FOREIGN KEY (session_id) 
  REFERENCES ai_coach_sessions(id) 
  ON DELETE CASCADE;

-- 10. Create index
CREATE INDEX IF NOT EXISTS idx_ai_coach_messages_session_id ON ai_coach_messages(session_id);

-- 11. Drop old constraint (optional, but cleaner)
-- ALTER TABLE ai_coach_messages DROP CONSTRAINT IF EXISTS ai_coach_messages_thread_id_fkey;