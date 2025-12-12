-- Enterprise-grade database performance optimization
-- Add strategic indexes for frequently queried tables

-- Profiles table optimization
CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON profiles(email);
CREATE INDEX IF NOT EXISTS idx_profiles_subscription_type ON profiles(subscription_type);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);

-- Pipeline sessions optimization
CREATE INDEX IF NOT EXISTS idx_pipeline_sessions_user_id ON pipeline_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_pipeline_sessions_status ON pipeline_sessions(status);
CREATE INDEX IF NOT EXISTS idx_pipeline_sessions_user_status ON pipeline_sessions(user_id, status);
CREATE INDEX IF NOT EXISTS idx_pipeline_sessions_created_at ON pipeline_sessions(created_at DESC);

-- Gratitude journal optimization
CREATE INDEX IF NOT EXISTS idx_gratitude_journal_user_id ON gratitude_journal(user_id);
CREATE INDEX IF NOT EXISTS idx_gratitude_journal_created_at ON gratitude_journal(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_gratitude_journal_user_date ON gratitude_journal(user_id, created_at DESC);

-- Habits optimization
CREATE INDEX IF NOT EXISTS idx_habits_user_id ON habits(user_id);
CREATE INDEX IF NOT EXISTS idx_habits_is_active ON habits(is_active);
CREATE INDEX IF NOT EXISTS idx_habits_user_active ON habits(user_id, is_active);

-- Content library optimization
CREATE INDEX IF NOT EXISTS idx_content_library_category ON content_library(category);
CREATE INDEX IF NOT EXISTS idx_content_library_pillar ON content_library(pillar_id);
CREATE INDEX IF NOT EXISTS idx_content_library_type ON content_library(content_type);
CREATE INDEX IF NOT EXISTS idx_content_library_published ON content_library(is_published);

-- Journey sessions optimization
CREATE INDEX IF NOT EXISTS idx_user_journey_sessions_user_id ON user_journey_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_journey_sessions_status ON user_journey_sessions(status);
CREATE INDEX IF NOT EXISTS idx_user_journey_sessions_created_at ON user_journey_sessions(created_at DESC);

-- Composite indexes for common query patterns
CREATE INDEX IF NOT EXISTS idx_pipeline_sessions_user_status_date ON pipeline_sessions(user_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_habits_user_active_created ON habits(user_id, is_active, created_at DESC);

-- Analyze tables to update statistics
ANALYZE profiles;
ANALYZE pipeline_sessions;
ANALYZE gratitude_journal;
ANALYZE habits;
ANALYZE content_library;
ANALYZE user_journey_sessions;