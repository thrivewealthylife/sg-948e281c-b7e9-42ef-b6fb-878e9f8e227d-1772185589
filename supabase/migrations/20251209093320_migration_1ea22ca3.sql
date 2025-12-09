-- Step 5: Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_voice_profiles_language_gender ON voice_profiles(language, gender);
CREATE INDEX IF NOT EXISTS idx_tts_context_settings_context ON tts_context_settings(context);