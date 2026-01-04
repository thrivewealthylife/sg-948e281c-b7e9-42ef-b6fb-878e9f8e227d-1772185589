-- Make thread_id nullable since we are switching to session_id
ALTER TABLE ai_coach_messages ALTER COLUMN thread_id DROP NOT NULL;

-- Ensure session_id is NOT NULL for new messages (enforce strict relationship)
-- First clean up any orphans (safety check)
DELETE FROM ai_coach_messages WHERE session_id IS NULL;
-- Now make it required
ALTER TABLE ai_coach_messages ALTER COLUMN session_id SET NOT NULL;