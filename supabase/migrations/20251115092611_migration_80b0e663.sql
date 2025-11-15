DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pgcrypto') THEN
    CREATE EXTENSION pgcrypto;
  END IF;
END$$;

CREATE TABLE IF NOT EXISTS public.user_backups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  provider text NOT NULL CHECK (provider IN ('supabase','supabase_table','google','dropbox','onedrive')),
  storage_path text,
  size integer DEFAULT 0,
  encrypted boolean DEFAULT false,
  data jsonb,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.user_backups ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' AND tablename = 'user_backups' AND policyname = 'Users can view their own backups'
  ) THEN
    CREATE POLICY "Users can view their own backups"
    ON public.user_backups
    FOR SELECT
    USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' AND tablename = 'user_backups' AND policyname = 'Users can insert their own backups'
  ) THEN
    CREATE POLICY "Users can insert their own backups"
    ON public.user_backups
    FOR INSERT
    WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' AND tablename = 'user_backups' AND policyname = 'Users can update their own backups'
  ) THEN
    CREATE POLICY "Users can update their own backups"
    ON public.user_backups
    FOR UPDATE
    USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' AND tablename = 'user_backups' AND policyname = 'Users can delete their own backups'
  ) THEN
    CREATE POLICY "Users can delete their own backups"
    ON public.user_backups
    FOR DELETE
    USING (auth.uid() = user_id);
  END IF;
END$$;

CREATE INDEX IF NOT EXISTS user_backups_user_id_idx ON public.user_backups (user_id);
CREATE INDEX IF NOT EXISTS user_backups_created_at_idx ON public.user_backups (created_at);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'user-backups') THEN
    INSERT INTO storage.buckets (id, name, public) VALUES ('user-backups', 'user-backups', false);
  END IF;
END$$;

-- Storage RLS policies to restrict access to user's own folder "user_id/...":
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'user-backups read own'
  ) THEN
    CREATE POLICY "user-backups read own"
    ON storage.objects
    FOR SELECT
    USING (
      bucket_id = 'user-backups'
      AND auth.uid() IS NOT NULL
      AND name LIKE (auth.uid()::text || '/%')
    );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'user-backups insert own'
  ) THEN
    CREATE POLICY "user-backups insert own"
    ON storage.objects
    FOR INSERT
    WITH CHECK (
      bucket_id = 'user-backups'
      AND auth.uid() IS NOT NULL
      AND name LIKE (auth.uid()::text || '/%')
    );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'user-backups update own'
  ) THEN
    CREATE POLICY "user-backups update own"
    ON storage.objects
    FOR UPDATE
    USING (
      bucket_id = 'user-backups'
      AND auth.uid() IS NOT NULL
      AND name LIKE (auth.uid()::text || '/%')
    )
    WITH CHECK (
      bucket_id = 'user-backups'
      AND auth.uid() IS NOT NULL
      AND name LIKE (auth.uid()::text || '/%')
    );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'user-backups delete own'
  ) THEN
    CREATE POLICY "user-backups delete own"
    ON storage.objects
    FOR DELETE
    USING (
      bucket_id = 'user-backups'
      AND auth.uid() IS NOT NULL
      AND name LIKE (auth.uid()::text || '/%')
    );
  END IF;
END$$;