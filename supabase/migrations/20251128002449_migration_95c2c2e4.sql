-- Add performance indexes for faster profile lookups
-- These indexes will dramatically speed up queries by user_id

-- Index on profiles.id (primary key - already exists, but let's ensure it's optimized)
CREATE INDEX IF NOT EXISTS idx_profiles_id ON profiles(id);

-- Index on profiles.email for faster email lookups
CREATE INDEX IF NOT EXISTS idx_profiles_email ON profiles(email);

-- Index on profiles.plan for filtering by plan type
CREATE INDEX IF NOT EXISTS idx_profiles_plan ON profiles(plan);

-- Index on profiles.subscription_status for active subscription queries
CREATE INDEX IF NOT EXISTS idx_profiles_subscription_status ON profiles(subscription_status);

-- Composite index for common query patterns (user_id + subscription checks)
CREATE INDEX IF NOT EXISTS idx_profiles_id_plan_status ON profiles(id, plan, subscription_status);

-- Index on updated_at for cache invalidation queries
CREATE INDEX IF NOT EXISTS idx_profiles_updated_at ON profiles(updated_at DESC);

COMMENT ON INDEX idx_profiles_id IS 'Primary lookup index for user profiles';
COMMENT ON INDEX idx_profiles_email IS 'Email lookup for authentication flows';
COMMENT ON INDEX idx_profiles_plan IS 'Plan filtering for access control';
COMMENT ON INDEX idx_profiles_subscription_status IS 'Subscription status checks';
COMMENT ON INDEX idx_profiles_id_plan_status IS 'Composite index for common access control queries';
COMMENT ON INDEX idx_profiles_updated_at IS 'Cache invalidation and freshness checks';