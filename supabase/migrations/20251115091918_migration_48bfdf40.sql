CREATE TABLE IF NOT EXISTS public.user_backups (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  provider TEXT NOT NULL DEFAULT 'supabase',
  storage_path TEXT NULL,
  size INTEGER NOT NULL DEFAULT 0,
  encrypted BOOLEAN NOT NULL DEFAULT FALSE,
  data JSONB NULL
);

ALTER TABLE public.user_backups ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their backups" ON public.user_backups;
CREATE POLICY "Users can view their backups" ON public.user_backups
FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their backups" ON public.user_backups;
CREATE POLICY "Users can insert their backups" ON public.user_backups
FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their backups" ON public.user_backups;
CREATE POLICY "Users can update their backups" ON public.user_backups
FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their backups" ON public.user_backups;
CREATE POLICY "Users can delete their backups" ON public.user_backups
FOR DELETE USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_user_backups_user_id_created_at ON public.user_backups(user_id, created_at DESC);