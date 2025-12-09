-- Add speed column to tts_context_settings table
-- Speed range: 0.25 to 4.0 (default: 1.0 = normal speed)
ALTER TABLE tts_context_settings 
ADD COLUMN IF NOT EXISTS speed DOUBLE PRECISION DEFAULT 1.0;

-- Update default speeds for different contexts
UPDATE tts_context_settings 
SET speed = 0.85 
WHERE context = 'meditation';

UPDATE tts_context_settings 
SET speed = 1.0 
WHERE context = 'general';

UPDATE tts_context_settings 
SET speed = 1.1 
WHERE context = 'exercise';

COMMENT ON COLUMN tts_context_settings.speed IS 'Voice speed multiplier: 0.25-4.0 (default 1.0). Lower = slower/calmer, Higher = faster/energetic';