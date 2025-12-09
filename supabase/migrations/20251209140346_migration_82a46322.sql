-- Add preview_text column to tts_context_settings table
ALTER TABLE tts_context_settings 
ADD COLUMN IF NOT EXISTS preview_text TEXT;

COMMENT ON COLUMN tts_context_settings.preview_text IS 'Custom text used for testing this context. If null, uses language-specific default text.';