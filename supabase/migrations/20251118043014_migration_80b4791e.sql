-- Add tts_preferences column to profiles table
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS tts_preferences JSONB DEFAULT '{"provider": "browser", "voiceGender": "female", "speed": 1.0, "volume": 1.0}'::jsonb;

-- Add index for faster queries
CREATE INDEX IF NOT EXISTS idx_profiles_tts_preferences ON profiles USING GIN (tts_preferences);

-- Add comment for documentation
COMMENT ON COLUMN profiles.tts_preferences IS 'User text-to-speech preferences including provider, voice gender, speed, and volume settings';