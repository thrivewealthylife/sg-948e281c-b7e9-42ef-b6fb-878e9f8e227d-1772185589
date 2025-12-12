-- Enterprise-grade database performance optimization
-- Add strategic indexes for frequently queried tables and common access patterns

-- Profiles table optimization (critical for auth and user lookups)
CREATE INDEX IF NOT EXISTS idx_profiles_email ON profiles(email) WHERE email IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_profiles_subscription_type ON profiles(subscription_type);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_stripe_customer ON profiles(stripe_customer_id) WHERE stripe_customer_id IS NOT NULL;

-- Pipeline sessions optimization (critical for home page and active sessions)
CREATE INDEX IF NOT EXISTS idx_pipeline_sessions_user_status_date ON pipeline_sessions(user_id, status, started_at DESC);
CREATE INDEX IF NOT EXISTS idx_pipeline_sessions_active ON pipeline_sessions(user_id) WHERE status = 'active';

-- Gratitude entries optimization
CREATE INDEX IF NOT EXISTS idx_gratitude_entries_user_date ON gratitude_entries(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_gratitude_entries_user_favorite ON gratitude_entries(user_id, is_favorite) WHERE is_favorite = true;

-- Habits optimization
CREATE INDEX IF NOT EXISTS idx_habits_user_active ON habits(user_id, is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_habit_completions_user_date ON habit_completions(user_id, completed_date DESC);

-- Content library optimization (for explore page and recommendations)
CREATE INDEX IF NOT EXISTS idx_content_library_active_type ON content_library(content_type, is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_meditation_library_active_category ON meditation_library(category, is_active, display_order) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_affirmation_library_active_category ON affirmation_library(category, is_active, display_order) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_gratitude_library_active_category ON gratitude_library(category, is_active, display_order) WHERE is_active = true;

-- Journey sessions optimization
CREATE INDEX IF NOT EXISTS idx_user_journey_sessions_user_status_date ON user_journey_sessions(user_id, created_at DESC) WHERE completed_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_user_journey_sessions_active ON user_journey_sessions(user_id) WHERE completed_at IS NULL;

-- AI coaching optimization
CREATE INDEX IF NOT EXISTS idx_ai_coaching_history_user_session_time ON ai_coaching_history(user_id, session_id, created_at DESC);

-- Journal entries optimization
CREATE INDEX IF NOT EXISTS idx_journal_entries_user_date_desc ON journal_entries(user_id, date DESC);

-- User progress optimization
CREATE INDEX IF NOT EXISTS idx_user_progress_user_pillar ON user_progress(user_id, pillar_id);
CREATE INDEX IF NOT EXISTS idx_user_progress_last_session ON user_progress(user_id, last_session_at DESC) WHERE last_session_at IS NOT NULL;

-- Content analytics optimization (for admin dashboards)
CREATE INDEX IF NOT EXISTS idx_content_analytics_content_event ON content_analytics(content_id, event_type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_content_analytics_user_event ON content_analytics(user_id, event_type) WHERE user_id IS NOT NULL;

-- Composite indexes for common query patterns
CREATE INDEX IF NOT EXISTS idx_pipelines_active_type ON pipelines(type, is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_daily_sessions_user_date ON daily_sessions(user_id, session_date DESC);

-- Analyze tables to update query planner statistics
ANALYZE profiles;
ANALYZE pipeline_sessions;
ANALYZE gratitude_entries;
ANALYZE habits;
ANALYZE habit_completions;
ANALYZE meditation_library;
ANALYZE affirmation_library;
ANALYZE gratitude_library;
ANALYZE visualization_library;
ANALYZE user_journey_sessions;
ANALYZE ai_coaching_history;
ANALYZE journal_entries;
ANALYZE user_progress;
ANALYZE content_analytics;
ANALYZE pipelines;
ANALYZE daily_sessions;

-- Create function to periodically refresh statistics (recommended to run weekly)
CREATE OR REPLACE FUNCTION refresh_table_statistics()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  ANALYZE profiles;
  ANALYZE pipeline_sessions;
  ANALYZE gratitude_entries;
  ANALYZE habits;
  ANALYZE meditation_library;
  ANALYZE user_journey_sessions;
  ANALYZE content_analytics;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION refresh_table_statistics() TO authenticated;

COMMENT ON FUNCTION refresh_table_statistics() IS 'Refreshes query planner statistics for key tables to maintain optimal query performance';