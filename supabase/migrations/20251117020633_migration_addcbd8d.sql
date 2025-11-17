-- Create noem_agents table to map pillars to their trained Noem agents
CREATE TABLE IF NOT EXISTS noem_agents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  pillar_id UUID NOT NULL REFERENCES pillars(id) ON DELETE CASCADE,
  pillar_name TEXT NOT NULL,
  agent_id TEXT NOT NULL,
  agent_name TEXT NOT NULL,
  webhook_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(pillar_id)
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_noem_agents_pillar_id ON noem_agents(pillar_id);
CREATE INDEX IF NOT EXISTS idx_noem_agents_active ON noem_agents(is_active);

-- Enable RLS
ALTER TABLE noem_agents ENABLE ROW LEVEL SECURITY;

-- Create policies for noem_agents
CREATE POLICY "Admin can manage noem agents" ON noem_agents
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'owner', 'superadmin')
    )
  );

CREATE POLICY "Users can view active noem agents" ON noem_agents
  FOR SELECT
  USING (is_active = true);

-- Create noem_chat_sessions table to track user conversations
CREATE TABLE IF NOT EXISTS noem_chat_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  pillar_id UUID NOT NULL REFERENCES pillars(id) ON DELETE CASCADE,
  agent_id TEXT NOT NULL,
  messages JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_noem_chat_sessions_user_id ON noem_chat_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_noem_chat_sessions_pillar_id ON noem_chat_sessions(pillar_id);

-- Enable RLS
ALTER TABLE noem_chat_sessions ENABLE ROW LEVEL SECURITY;

-- Create policies for noem_chat_sessions
CREATE POLICY "Users can view their own chat sessions" ON noem_chat_sessions
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own chat sessions" ON noem_chat_sessions
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own chat sessions" ON noem_chat_sessions
  FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own chat sessions" ON noem_chat_sessions
  FOR DELETE
  USING (auth.uid() = user_id);