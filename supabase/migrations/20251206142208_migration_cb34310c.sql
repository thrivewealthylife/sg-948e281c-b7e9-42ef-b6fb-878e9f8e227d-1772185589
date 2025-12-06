-- Content Analytics & Performance Tracking Tables

-- Track content views/plays
CREATE TABLE IF NOT EXISTS content_analytics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  content_id UUID NOT NULL,
  content_type TEXT NOT NULL CHECK (content_type IN ('meditation', 'affirmation', 'gratitude', 'visualization')),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL CHECK (event_type IN ('view', 'play', 'complete', 'favorite', 'unfavorite', 'skip')),
  language TEXT DEFAULT 'en',
  duration_seconds INTEGER,
  completion_percentage INTEGER,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_content_analytics_content ON content_analytics(content_id, content_type);
CREATE INDEX idx_content_analytics_user ON content_analytics(user_id);
CREATE INDEX idx_content_analytics_event ON content_analytics(event_type);
CREATE INDEX idx_content_analytics_created ON content_analytics(created_at DESC);
CREATE INDEX idx_content_analytics_language ON content_analytics(language);

-- Enable RLS
ALTER TABLE content_analytics ENABLE ROW LEVEL SECURITY;

-- Policies for content_analytics
CREATE POLICY "Users can insert their own analytics" ON content_analytics
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view their own analytics" ON content_analytics
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all analytics" ON content_analytics
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('admin', 'super_admin')
    )
  );

-- Aggregated content performance view
CREATE TABLE IF NOT EXISTS content_performance_summary (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  content_id UUID NOT NULL,
  content_type TEXT NOT NULL,
  total_views INTEGER DEFAULT 0,
  total_plays INTEGER DEFAULT 0,
  total_completions INTEGER DEFAULT 0,
  total_favorites INTEGER DEFAULT 0,
  avg_completion_percentage NUMERIC(5,2) DEFAULT 0,
  views_by_language JSONB DEFAULT '{}',
  last_updated TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(content_id, content_type)
);

CREATE INDEX idx_performance_content ON content_performance_summary(content_id, content_type);
CREATE INDEX idx_performance_views ON content_performance_summary(total_views DESC);
CREATE INDEX idx_performance_updated ON content_performance_summary(last_updated DESC);

-- Enable RLS
ALTER TABLE content_performance_summary ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view performance summaries" ON content_performance_summary
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('admin', 'super_admin')
    )
  );

CREATE POLICY "Admins can update performance summaries" ON content_performance_summary
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('admin', 'super_admin')
    )
  );