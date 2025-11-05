-- 1. Add crm_lead_id to profiles table
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS crm_lead_id TEXT;

-- 2. Create ai_coaching_sessions table
CREATE TABLE IF NOT EXISTS public.ai_coaching_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    user_message TEXT NOT NULL,
    ai_response TEXT,
    session_date TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Enable RLS for ai_coaching_sessions
ALTER TABLE public.ai_coaching_sessions ENABLE ROW LEVEL SECURITY;

-- Policies for ai_coaching_sessions
CREATE POLICY "Users can manage their own AI coaching sessions"
ON public.ai_coaching_sessions
FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- 3. Create crm_sync_log table
CREATE TABLE IF NOT EXISTS public.crm_sync_log (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    sync_type TEXT NOT NULL,
    identifier TEXT,
    sync_data JSONB,
    status TEXT DEFAULT 'success',
    error_message TEXT,
    synced_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Enable RLS for crm_sync_log
ALTER TABLE public.crm_sync_log ENABLE ROW LEVEL SECURITY;

-- Simple policy: users can view their own logs
CREATE POLICY "Users can view their own CRM sync logs"
ON public.crm_sync_log
FOR SELECT
USING (auth.uid() = user_id);