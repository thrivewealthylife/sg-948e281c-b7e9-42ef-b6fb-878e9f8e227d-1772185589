-- Create pillar_agents table for admin-controlled agent instructions
CREATE TABLE IF NOT EXISTS pillar_agents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  pillar_id UUID NOT NULL REFERENCES pillars(id) ON DELETE CASCADE,
  agent_name TEXT,
  agent_description TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id),
  UNIQUE(pillar_id)
);

-- Create pillar_agent_sections for the 10-section framework
CREATE TABLE IF NOT EXISTS pillar_agent_sections (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  agent_id UUID NOT NULL REFERENCES pillar_agents(id) ON DELETE CASCADE,
  section_key TEXT NOT NULL,
  section_title TEXT NOT NULL,
  section_content TEXT,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(agent_id, section_key)
);

-- Enable RLS on both tables
ALTER TABLE pillar_agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE pillar_agent_sections ENABLE ROW LEVEL SECURITY;

-- RLS Policies: Admin-only write, all authenticated users can read
CREATE POLICY "Anyone can view pillar agents" ON pillar_agents 
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Only admins can insert pillar agents" ON pillar_agents 
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Only admins can update pillar agents" ON pillar_agents 
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Only admins can delete pillar agents" ON pillar_agents 
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role = 'admin'
    )
  );

-- RLS Policies for agent sections
CREATE POLICY "Anyone can view agent sections" ON pillar_agent_sections 
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Only admins can insert agent sections" ON pillar_agent_sections 
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Only admins can update agent sections" ON pillar_agent_sections 
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Only admins can delete agent sections" ON pillar_agent_sections 
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role = 'admin'
    )
  );

-- Create indexes for performance
CREATE INDEX idx_pillar_agents_pillar ON pillar_agents(pillar_id);
CREATE INDEX idx_pillar_agents_active ON pillar_agents(is_active);
CREATE INDEX idx_agent_sections_agent ON pillar_agent_sections(agent_id);
CREATE INDEX idx_agent_sections_order ON pillar_agent_sections(display_order);

-- Add trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_pillar_agents_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER pillar_agents_updated_at
  BEFORE UPDATE ON pillar_agents
  FOR EACH ROW
  EXECUTE FUNCTION update_pillar_agents_updated_at();

CREATE TRIGGER pillar_agent_sections_updated_at
  BEFORE UPDATE ON pillar_agent_sections
  FOR EACH ROW
  EXECUTE FUNCTION update_pillar_agents_updated_at();