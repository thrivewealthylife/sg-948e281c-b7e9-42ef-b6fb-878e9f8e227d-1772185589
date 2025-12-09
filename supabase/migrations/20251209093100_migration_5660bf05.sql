-- Step 1: Create new tts_context_settings table
CREATE TABLE IF NOT EXISTS tts_context_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  context TEXT NOT NULL UNIQUE,
  
  -- ElevenLabs TTS parameters
  stability FLOAT DEFAULT 0.5,
  similarity_boost FLOAT DEFAULT 0.75,
  style FLOAT DEFAULT 0.0,
  use_speaker_boost BOOLEAN DEFAULT true,
  
  -- Speaking style
  speaking_rate FLOAT DEFAULT 1.0,
  
  -- Prompt modifiers
  tone_instruction TEXT,
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE tts_context_settings ENABLE ROW LEVEL SECURITY;

-- Public read policy (anyone can read settings)
CREATE POLICY "Anyone can view TTS context settings" ON tts_context_settings
  FOR SELECT USING (true);

-- Admin write policy
CREATE POLICY "Admins can manage TTS context settings" ON tts_context_settings
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'owner')
    )
  );

-- Insert default context settings
INSERT INTO tts_context_settings (context, stability, similarity_boost, style, use_speaker_boost, speaking_rate, tone_instruction) VALUES
  ('general', 0.5, 0.75, 0.0, true, 1.0, 'Speak naturally and conversationally with a warm, friendly tone.'),
  ('meditation', 0.8, 0.7, 0.2, true, 0.85, 'Speak slowly and soothingly with gentle pauses between sentences. Use a calm, peaceful tone.'),
  ('exercise', 0.6, 0.75, 0.1, true, 1.1, 'Speak with energy and encouragement. Use an uplifting, motivating tone.'),
  ('affirmation', 0.7, 0.8, 0.15, true, 0.95, 'Speak with confidence and conviction. Emphasize positive statements powerfully.'),
  ('visualization', 0.75, 0.7, 0.2, true, 0.9, 'Speak slowly with vivid descriptive language. Create an immersive, dreamlike atmosphere.')
ON CONFLICT (context) DO NOTHING;

-- Step 2: Update voice_configurations to remove redundant context-based entries
-- First, let's see what we have
COMMENT ON TABLE tts_context_settings IS 'Context-specific TTS settings for dynamic voice adjustments';