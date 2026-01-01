-- AI Coach Threads Table
CREATE TABLE IF NOT EXISTS ai_coach_threads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  metadata JSONB DEFAULT '{}'::jsonb
);

-- AI Coach Messages Table
CREATE TABLE IF NOT EXISTS ai_coach_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id UUID NOT NULL REFERENCES ai_coach_threads(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  metadata JSONB DEFAULT '{}'::jsonb
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_ai_coach_threads_user_id ON ai_coach_threads(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_coach_threads_updated_at ON ai_coach_threads(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_coach_messages_thread_id ON ai_coach_messages(thread_id);
CREATE INDEX IF NOT EXISTS idx_ai_coach_messages_created_at ON ai_coach_messages(created_at);

-- Enable RLS
ALTER TABLE ai_coach_threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_coach_messages ENABLE ROW LEVEL SECURITY;

-- RLS Policies for ai_coach_threads
CREATE POLICY "Users can view their own threads" 
  ON ai_coach_threads FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own threads" 
  ON ai_coach_threads FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own threads" 
  ON ai_coach_threads FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own threads" 
  ON ai_coach_threads FOR DELETE 
  USING (auth.uid() = user_id);

-- RLS Policies for ai_coach_messages
CREATE POLICY "Users can view messages in their threads" 
  ON ai_coach_messages FOR SELECT 
  USING (
    EXISTS (
      SELECT 1 FROM ai_coach_threads 
      WHERE ai_coach_threads.id = ai_coach_messages.thread_id 
      AND ai_coach_threads.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert messages in their threads" 
  ON ai_coach_messages FOR INSERT 
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM ai_coach_threads 
      WHERE ai_coach_threads.id = ai_coach_messages.thread_id 
      AND ai_coach_threads.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update messages in their threads" 
  ON ai_coach_messages FOR UPDATE 
  USING (
    EXISTS (
      SELECT 1 FROM ai_coach_threads 
      WHERE ai_coach_threads.id = ai_coach_messages.thread_id 
      AND ai_coach_threads.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete messages in their threads" 
  ON ai_coach_messages FOR DELETE 
  USING (
    EXISTS (
      SELECT 1 FROM ai_coach_threads 
      WHERE ai_coach_threads.id = ai_coach_messages.thread_id 
      AND ai_coach_threads.user_id = auth.uid()
    )
  );

-- Function to auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-update updated_at on ai_coach_threads
CREATE TRIGGER update_ai_coach_threads_updated_at
  BEFORE UPDATE ON ai_coach_threads
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();