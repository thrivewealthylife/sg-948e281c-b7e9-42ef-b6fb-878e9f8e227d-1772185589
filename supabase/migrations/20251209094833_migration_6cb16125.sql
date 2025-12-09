-- Remove speaking_rate column from database as it's not used
ALTER TABLE tts_context_settings DROP COLUMN IF EXISTS speaking_rate;