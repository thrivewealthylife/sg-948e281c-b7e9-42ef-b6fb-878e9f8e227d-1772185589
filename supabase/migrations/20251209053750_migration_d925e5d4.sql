-- Create voice configurations table
CREATE TABLE IF NOT EXISTS voice_configurations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  language VARCHAR(10) NOT NULL, -- en, fr, es, ar
  context VARCHAR(50) NOT NULL, -- meditation, general, affirmation, visualization, breathing
  gender VARCHAR(20) NOT NULL, -- male, female, neutral
  voice_id VARCHAR(100) NOT NULL, -- ElevenLabs voice ID
  voice_name VARCHAR(100), -- Friendly name (e.g., "Sarah - Calm")
  voice_description TEXT,
  is_default BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Ensure unique combination
  UNIQUE(language, context, gender)
);

-- Enable RLS
ALTER TABLE voice_configurations ENABLE ROW LEVEL SECURITY;

-- Admin-only policies
CREATE POLICY "Admins can view voice configs" 
  ON voice_configurations FOR SELECT 
  USING (
    auth.uid() IN (
      SELECT id FROM profiles WHERE role IN ('admin', 'owner', 'superadmin')
    )
  );

CREATE POLICY "Admins can insert voice configs" 
  ON voice_configurations FOR INSERT 
  WITH CHECK (
    auth.uid() IN (
      SELECT id FROM profiles WHERE role IN ('admin', 'owner', 'superadmin')
    )
  );

CREATE POLICY "Admins can update voice configs" 
  ON voice_configurations FOR UPDATE 
  USING (
    auth.uid() IN (
      SELECT id FROM profiles WHERE role IN ('admin', 'owner', 'superadmin')
    )
  );

CREATE POLICY "Admins can delete voice configs" 
  ON voice_configurations FOR DELETE 
  USING (
    auth.uid() IN (
      SELECT id FROM profiles WHERE role IN ('admin', 'owner', 'superadmin')
    )
  );

-- Public read policy for voice services
CREATE POLICY "Anyone can view active voice configs" 
  ON voice_configurations FOR SELECT 
  USING (is_active = true);

-- Insert default configurations (using current hardcoded values)
INSERT INTO voice_configurations (language, context, gender, voice_id, voice_name, voice_description, is_default) VALUES
  -- English voices
  ('en', 'general', 'female', 'EXAVITQu4vr4xnSDxMaL', 'Sarah - Calm', 'Calm and reassuring voice for general coaching', true),
  ('en', 'general', 'male', '21m00Tcm4TlvDq8ikWAM', 'Marcus - Energetic', 'Energetic and motivating voice for general coaching', false),
  ('en', 'meditation', 'female', 'EXAVITQu4vr4xnSDxMaL', 'Sarah - Meditative', 'Soft, soothing voice for meditation', true),
  ('en', 'meditation', 'male', '21m00Tcm4TlvDq8ikWAM', 'Marcus - Zen', 'Deep, calming voice for meditation', false),
  ('en', 'affirmation', 'female', 'EXAVITQu4vr4xnSDxMaL', 'Sarah - Empowering', 'Confident, empowering voice for affirmations', true),
  ('en', 'affirmation', 'male', '21m00Tcm4TlvDq8ikWAM', 'Marcus - Powerful', 'Strong, confident voice for affirmations', false),
  
  -- French voices
  ('fr', 'general', 'female', 'EXAVITQu4vr4xnSDxMaL', 'Amélie - Calme', 'Voix calme et rassurante', true),
  ('fr', 'meditation', 'female', 'EXAVITQu4vr4xnSDxMaL', 'Amélie - Méditative', 'Voix douce pour la méditation', true),
  
  -- Spanish voices
  ('es', 'general', 'female', 'EXAVITQu4vr4xnSDxMaL', 'Sofía - Cálida', 'Voz cálida y empática', true),
  ('es', 'meditation', 'female', 'EXAVITQu4vr4xnSDxMaL', 'Sofía - Meditativa', 'Voz suave para meditación', true),
  
  -- Arabic voices
  ('ar', 'general', 'female', 'EXAVITQu4vr4xnSDxMaL', 'Layla - دافئ', 'صوت دافئ ومتعاطف', true),
  ('ar', 'meditation', 'female', 'EXAVITQu4vr4xnSDxMaL', 'Layla - تأملي', 'صوت ناعم للتأمل', true)
ON CONFLICT (language, context, gender) DO NOTHING;

-- Create index for faster lookups
CREATE INDEX idx_voice_configs_lookup ON voice_configurations(language, context, gender, is_active);

COMMENT ON TABLE voice_configurations IS 'Stores ElevenLabs voice configurations for different languages, contexts, and genders';