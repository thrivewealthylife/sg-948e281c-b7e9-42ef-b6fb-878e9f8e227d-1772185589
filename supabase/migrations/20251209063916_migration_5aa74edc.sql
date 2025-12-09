-- HIGH PRIORITY DATABASE INDEXES
-- These indexes will dramatically improve query performance for common operations

-- ============================================
-- PROFILES TABLE (Most Critical)
-- ============================================
-- User queries by subscription status
CREATE INDEX IF NOT EXISTS idx_profiles_subscription_status ON profiles(subscription_status);

-- User queries by subscription type
CREATE INDEX IF NOT EXISTS idx_profiles_subscription_type ON profiles(subscription_type);

-- Stripe customer lookups
CREATE INDEX IF NOT EXISTS idx_profiles_stripe_subscription ON profiles(stripe_subscription_id);

-- Admin/role lookups (already exists but let's ensure)
-- CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role); -- Already exists

-- ============================================
-- AI_COACHING_HISTORY (Heavy Read Operations)
-- ============================================
-- Session-based queries
CREATE INDEX IF NOT EXISTS idx_ai_coaching_session ON ai_coaching_history(session_id);

-- Time-based queries for analytics
CREATE INDEX IF NOT EXISTS idx_ai_coaching_created ON ai_coaching_history(created_at DESC);

-- User + time composite for efficient pagination
CREATE INDEX IF NOT EXISTS idx_ai_coaching_user_time ON ai_coaching_history(user_id, created_at DESC);

-- ============================================
-- PIPELINE_SESSIONS (Daily Exercise System)
-- ============================================
-- Status-based queries (active sessions)
CREATE INDEX IF NOT EXISTS idx_pipeline_status ON pipeline_sessions(status);

-- User + status composite for dashboard queries
CREATE INDEX IF NOT EXISTS idx_pipeline_user_status ON pipeline_sessions(user_id, status);

-- ============================================
-- USER_JOURNEY_SESSIONS (Transformation Journeys)
-- ============================================
-- User + journey composite for quick lookups
CREATE INDEX IF NOT EXISTS idx_journey_user_name ON user_journey_sessions(user_id, journey_name);

-- Status for filtering active journeys
CREATE INDEX IF NOT EXISTS idx_journey_status ON user_journey_sessions(completed_at) WHERE completed_at IS NULL;

-- ============================================
-- CONTENT LIBRARY TABLES (High Read Volume)
-- ============================================
-- Category filters (most common query)
CREATE INDEX IF NOT EXISTS idx_meditation_category ON meditation_library(category);
CREATE INDEX IF NOT EXISTS idx_affirmation_category ON affirmation_library(category);
CREATE INDEX IF NOT EXISTS idx_visualization_category ON visualization_library(category);
CREATE INDEX IF NOT EXISTS idx_gratitude_category ON gratitude_library(category);

-- Active content filtering
CREATE INDEX IF NOT EXISTS idx_affirmation_active ON affirmation_library(is_active);

-- Display order for sorting
CREATE INDEX IF NOT EXISTS idx_meditation_order ON meditation_library(display_order);
CREATE INDEX IF NOT EXISTS idx_affirmation_order ON affirmation_library(display_order);

-- ============================================
-- HABITS & COMPLETIONS (Daily Operations)
-- ============================================
-- Active habits lookup
-- CREATE INDEX IF NOT EXISTS idx_habits_is_active ON habits(is_active); -- Already exists

-- Habit + date composite for daily check
CREATE INDEX IF NOT EXISTS idx_habit_completion_date ON habit_completions(habit_id, completed_date DESC);

-- ============================================
-- GRATITUDE & JOURNAL ENTRIES (User Content)
-- ============================================
-- Favorites filter
-- CREATE INDEX IF NOT EXISTS idx_gratitude_entries_is_favorite ON gratitude_entries(is_favorite); -- Already exists

-- Recent entries
CREATE INDEX IF NOT EXISTS idx_journal_recent ON journal_entries(user_id, date DESC);

-- ============================================
-- USER_PROGRESS (Performance Tracking)
-- ============================================
-- User + pillar composite
-- CREATE INDEX IF NOT EXISTS idx_user_progress_user_id ON user_progress(user_id); -- Already exists
-- CREATE INDEX IF NOT EXISTS idx_user_progress_pillar_id ON user_progress(pillar_id); -- Already exists

-- Last activity for streak calculations
CREATE INDEX IF NOT EXISTS idx_user_progress_activity ON user_progress(last_session_at DESC);

-- ============================================
-- CONTENT_ANALYTICS (Heavy Write & Read)
-- ============================================
-- Already has good indexes, but let's add composite
CREATE INDEX IF NOT EXISTS idx_analytics_user_type ON content_analytics(user_id, content_type, created_at DESC);

-- ============================================
-- USER_TOKEN_USAGE (Rate Limiting)
-- ============================================
-- Reset date for daily/monthly checks
CREATE INDEX IF NOT EXISTS idx_token_usage_reset ON user_token_usage(last_reset_date);

-- ============================================
-- CARTS & ORDERS (E-commerce)
-- ============================================
-- Cart status for cleanup
CREATE INDEX IF NOT EXISTS idx_carts_status ON carts(status);

-- Order status for admin dashboard
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);

-- Recent orders
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at DESC);

-- ============================================
-- MOOD_LOGS (Emotion Tracking)
-- ============================================
-- User + date composite for charts
CREATE INDEX IF NOT EXISTS idx_mood_logs_user_date ON mood_logs(user_id, created_at DESC);

-- Mood type for analytics
CREATE INDEX IF NOT EXISTS idx_mood_logs_mood ON mood_logs(mood);