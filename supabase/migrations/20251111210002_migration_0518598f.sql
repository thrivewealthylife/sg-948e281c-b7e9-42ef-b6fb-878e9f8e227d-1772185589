-- 1. Add metadata column to profiles table for user preferences
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS metadata JSONB;

-- 2. Add content_ids column to daily_sessions table for tracking activity
ALTER TABLE daily_sessions ADD COLUMN IF NOT EXISTS content_ids UUID[];

-- 3. Create user_content_interactions table for AI learning
CREATE TABLE IF NOT EXISTS public.user_content_interactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    content_id UUID NOT NULL,
    content_type TEXT NOT NULL,
    interaction_type TEXT NOT NULL, -- e.g., 'view', 'complete', 'favorite', 'skip'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Enable RLS for the new table
ALTER TABLE public.user_content_interactions ENABLE ROW LEVEL SECURITY;

-- 5. Create RLS policies for the new table
CREATE POLICY "Users can manage their own interactions" ON public.user_content_interactions
FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);