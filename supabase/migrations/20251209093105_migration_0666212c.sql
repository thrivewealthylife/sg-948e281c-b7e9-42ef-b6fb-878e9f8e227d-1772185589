-- Step 5: Remove context column from voice_configurations
-- (Make it optional first, then we can remove it later if needed)
ALTER TABLE voice_configurations 
  ALTER COLUMN context DROP NOT NULL;

-- Update the table comment
COMMENT ON TABLE voice_configurations IS 'Voice configurations: one voice per language+gender combination. Context-specific settings are in tts_context_settings.';
COMMENT ON COLUMN voice_configurations.context IS 'DEPRECATED: Context is now handled via tts_context_settings table. This column will be removed in future migration.';