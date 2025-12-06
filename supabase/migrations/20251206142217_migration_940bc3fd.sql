-- Smart Content Recommendations Tables

-- Content relationships and similarities
CREATE TABLE IF NOT EXISTS content_relationships (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  content_id_1 UUID NOT NULL,
  content_type_1 TEXT NOT NULL,
  content_id_2 UUID NOT NULL,
  content_type_2 TEXT NOT NULL,
  relationship_type TEXT NOT NULL CHECK (relationship_type IN ('related', 'similar', 'prerequisite', 'follow_up', 'alternative')),
  similarity_score NUMERIC(3,2) DEFAULT 0.5,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(content_id_1, content_id_2, relationship_type)
);

CREATE INDEX idx_relationships_content1 ON content_relationships(content_id_1, content_type_1);
CREATE INDEX idx_relationships_content2 ON content_relationships(content_id_2, content_type_2);
CREATE INDEX idx_relationships_score ON content_relationships(similarity_score DESC);

-- Enable RLS
ALTER TABLE content_relationships ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view content relationships" ON content_relationships
  FOR SELECT USING (true);

CREATE POLICY "Admins can manage content relationships" ON content_relationships
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('admin', 'super_admin')
    )
  );

-- AI-generated content recommendations
CREATE TABLE IF NOT EXISTS content_recommendations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  content_id UUID NOT NULL,
  content_type TEXT NOT NULL,
  recommendation_type TEXT NOT NULL CHECK (recommendation_type IN ('auto_tag', 'category', 'related_content', 'translation_priority', 'quality_improvement')),
  recommendation_data JSONB NOT NULL,
  confidence_score NUMERIC(3,2) DEFAULT 0.5,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'applied')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  reviewed_by UUID REFERENCES auth.users(id),
  reviewed_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_recommendations_content ON content_recommendations(content_id, content_type);
CREATE INDEX idx_recommendations_status ON content_recommendations(status);
CREATE INDEX idx_recommendations_type ON content_recommendations(recommendation_type);

-- Enable RLS
ALTER TABLE content_recommendations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage recommendations" ON content_recommendations
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('admin', 'super_admin')
    )
  );

-- Content tags for organization
CREATE TABLE IF NOT EXISTS content_tags (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  content_id UUID NOT NULL,
  content_type TEXT NOT NULL,
  tag TEXT NOT NULL,
  tag_type TEXT DEFAULT 'manual' CHECK (tag_type IN ('manual', 'auto', 'ai_suggested')),
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(content_id, content_type, tag)
);

CREATE INDEX idx_tags_content ON content_tags(content_id, content_type);
CREATE INDEX idx_tags_tag ON content_tags(tag);
CREATE INDEX idx_tags_type ON content_tags(tag_type);

-- Enable RLS
ALTER TABLE content_tags ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view content tags" ON content_tags
  FOR SELECT USING (true);

CREATE POLICY "Admins can manage content tags" ON content_tags
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('admin', 'super_admin')
    )
  );