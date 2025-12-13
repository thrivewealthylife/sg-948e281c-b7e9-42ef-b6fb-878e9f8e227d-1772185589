-- Create voice_personas table for dynamic voice management
CREATE TABLE IF NOT EXISTS voice_personas (
  persona_id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  elevenlabs_voice_id TEXT NOT NULL,
  gender TEXT NOT NULL CHECK (gender IN ('male', 'female', 'neutral')),
  language TEXT NOT NULL CHECK (language IN ('en', 'fr', 'es', 'ar')),
  tone TEXT CHECK (tone IN ('calm', 'energetic', 'warm', 'professional', 'friendly')),
  use_cases TEXT[] DEFAULT '{}',
  is_default BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE voice_personas ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Anyone can view active voice personas"
  ON voice_personas FOR SELECT
  USING (is_active = true);

CREATE POLICY "Admins can manage voice personas"
  ON voice_personas FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'super_admin')
    )
  );

-- Create indexes
CREATE INDEX idx_voice_personas_language ON voice_personas(language);
CREATE INDEX idx_voice_personas_gender ON voice_personas(gender);
CREATE INDEX idx_voice_personas_active ON voice_personas(is_active);
CREATE INDEX idx_voice_personas_default ON voice_personas(is_default) WHERE is_default = true;

-- Insert default voice personas
INSERT INTO voice_personas (persona_id, name, description, elevenlabs_voice_id, gender, language, tone, use_cases, is_default) VALUES
  ('sarah-calm', 'Sarah', 'Calm and reassuring voice perfect for meditation', 'EXAVITQu4vr4xnSDxMaL', 'female', 'en', 'calm', ARRAY['meditation', 'stress-relief', 'sleep'], true),
  ('marcus-energetic', 'Marcus', 'Energetic and motivating voice for exercise', '21m00Tcm4TlvDq8ikWAM', 'male', 'en', 'energetic', ARRAY['motivation', 'morning-routine', 'exercise'], false),
  ('emily-warm', 'Emily', 'Warm and friendly coaching voice', 'LcfcDJNUP1GQjkzn1xUU', 'female', 'en', 'warm', ARRAY['coaching', 'conversation'], false),
  ('amelie-calm-fr', 'Amélie', 'Voix française calme et apaisante', 'XB0fDUnXU5powFXDhCwa', 'female', 'fr', 'calm', ARRAY['meditation', 'coaching'], true),
  ('sofia-warm-es', 'Sofía', 'Voz española cálida y motivadora', 'EXAVITQu4vr4xnSDxMaL', 'female', 'es', 'warm', ARRAY['coaching', 'motivation'], true),
  ('layla-warm-ar', 'ليلى', 'صوت عربي دافئ ومهدئ', 'EXAVITQu4vr4xnSDxMaL', 'female', 'ar', 'warm', ARRAY['meditation', 'coaching'], true);

COMMENT ON TABLE voice_personas IS 'Stores voice persona configurations for AI coach TTS';
COMMENT ON COLUMN voice_personas.persona_id IS 'Unique identifier for the voice persona';
COMMENT ON COLUMN voice_personas.elevenlabs_voice_id IS 'ElevenLabs voice ID for TTS synthesis';
COMMENT ON COLUMN voice_personas.use_cases IS 'Array of use case tags (meditation, coaching, etc.)';
COMMENT ON COLUMN voice_personas.is_default IS 'Whether this is the default voice for its language/gender';