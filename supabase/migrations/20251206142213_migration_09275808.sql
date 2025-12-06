-- Translation Memory System Tables

-- Store translation pairs for reuse
CREATE TABLE IF NOT EXISTS translation_memory (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  source_text TEXT NOT NULL,
  source_language TEXT NOT NULL DEFAULT 'en',
  target_text TEXT NOT NULL,
  target_language TEXT NOT NULL,
  content_type TEXT,
  context TEXT,
  usage_count INTEGER DEFAULT 1,
  quality_score NUMERIC(3,2) DEFAULT 1.0,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_used_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  metadata JSONB DEFAULT '{}'
);

CREATE INDEX idx_translation_source ON translation_memory(source_text, source_language, target_language);
CREATE INDEX idx_translation_target ON translation_memory(target_language);
CREATE INDEX idx_translation_usage ON translation_memory(usage_count DESC);
CREATE INDEX idx_translation_quality ON translation_memory(quality_score DESC);

-- Enable RLS
ALTER TABLE translation_memory ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage translation memory" ON translation_memory
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('admin', 'super_admin')
    )
  );

-- Translation glossary for terminology consistency
CREATE TABLE IF NOT EXISTS translation_glossary (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  term TEXT NOT NULL,
  source_language TEXT NOT NULL DEFAULT 'en',
  translations JSONB NOT NULL DEFAULT '{}',
  category TEXT,
  notes TEXT,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(term, source_language)
);

CREATE INDEX idx_glossary_term ON translation_glossary(term);
CREATE INDEX idx_glossary_category ON translation_glossary(category);

-- Enable RLS
ALTER TABLE translation_glossary ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage glossary" ON translation_glossary
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('admin', 'super_admin')
    )
  );