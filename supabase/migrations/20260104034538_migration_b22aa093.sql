-- Add agent_id column to voice_profiles table for ElevenLabs Conversational AI agents
ALTER TABLE voice_profiles
ADD COLUMN IF NOT EXISTS agent_id TEXT;

COMMENT ON COLUMN voice_profiles.agent_id IS 'ElevenLabs Conversational AI agent ID for natural conversations';