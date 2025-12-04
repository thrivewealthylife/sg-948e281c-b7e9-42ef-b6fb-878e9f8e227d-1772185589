ALTER TABLE public.user_progress
ADD COLUMN IF NOT EXISTS total_sessions INTEGER DEFAULT 0;