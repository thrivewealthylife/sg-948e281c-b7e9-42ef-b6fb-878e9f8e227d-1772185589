-- Create live_call_transcripts table for voice conversation history
CREATE TABLE IF NOT EXISTS live_call_transcripts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT 'Live Call',
  conversation_data JSONB NOT NULL DEFAULT '[]'::jsonb,
  duration_seconds INTEGER,
  language TEXT DEFAULT 'en',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE live_call_transcripts ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own transcripts"
  ON live_call_transcripts FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own transcripts"
  ON live_call_transcripts FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own transcripts"
  ON live_call_transcripts FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own transcripts"
  ON live_call_transcripts FOR DELETE
  USING (auth.uid() = user_id);

-- Indexes for performance
CREATE INDEX idx_live_call_transcripts_user_id ON live_call_transcripts(user_id);
CREATE INDEX idx_live_call_transcripts_created_at ON live_call_transcripts(created_at DESC);

-- Comment
COMMENT ON TABLE live_call_transcripts IS 'Stores transcripts from live voice calls with ElevenLabs agent';