CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS public.shorts_library (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  type TEXT NOT NULL CHECK (type IN ('video','message','affirmation')),
  title TEXT NULL,
  message TEXT NULL,
  author TEXT NULL,
  image_url TEXT NULL,
  video_url TEXT NULL,
  duration TEXT NULL,
  category TEXT NULL DEFAULT 'Wisdom',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Idempotent column adds (for older tables)
ALTER TABLE public.shorts_library ADD COLUMN IF NOT EXISTS title TEXT;
ALTER TABLE public.shorts_library ADD COLUMN IF NOT EXISTS message TEXT;
ALTER TABLE public.shorts_library ADD COLUMN IF NOT EXISTS author TEXT;
ALTER TABLE public.shorts_library ADD COLUMN IF NOT EXISTS image_url TEXT;
ALTER TABLE public.shorts_library ADD COLUMN IF NOT EXISTS video_url TEXT;
ALTER TABLE public.shorts_library ADD COLUMN IF NOT EXISTS duration TEXT;
ALTER TABLE public.shorts_library ADD COLUMN IF NOT EXISTS category TEXT;
ALTER TABLE public.shorts_library ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;
ALTER TABLE public.shorts_library ADD COLUMN IF NOT EXISTS display_order INTEGER DEFAULT 0;
ALTER TABLE public.shorts_library ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE public.shorts_library ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- Ensure NOT NULL and defaults where appropriate
ALTER TABLE public.shorts_library ALTER COLUMN is_active SET NOT NULL;
ALTER TABLE public.shorts_library ALTER COLUMN display_order SET NOT NULL;
ALTER TABLE public.shorts_library ALTER COLUMN type SET NOT NULL;

-- RLS
ALTER TABLE public.shorts_library ENABLE ROW LEVEL SECURITY;

-- Policies (idempotent via DO blocks)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' AND tablename = 'shorts_library' AND policyname = 'Anyone can view shorts'
  ) THEN
    CREATE POLICY "Anyone can view shorts" ON public.shorts_library
      FOR SELECT USING (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' AND tablename = 'shorts_library' AND policyname = 'Users can insert shorts'
  ) THEN
    CREATE POLICY "Users can insert shorts" ON public.shorts_library
      FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' AND tablename = 'shorts_library' AND policyname = 'Users can update shorts'
  ) THEN
    CREATE POLICY "Users can update shorts" ON public.shorts_library
      FOR UPDATE USING (auth.uid() IS NOT NULL);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' AND tablename = 'shorts_library' AND policyname = 'Users can delete shorts'
  ) THEN
    CREATE POLICY "Users can delete shorts" ON public.shorts_library
      FOR DELETE USING (auth.uid() IS NOT NULL);
  END IF;
END
$$;

-- Helpful indexes
CREATE INDEX IF NOT EXISTS shorts_library_active_order_idx ON public.shorts_library (is_active, display_order);
CREATE INDEX IF NOT EXISTS shorts_library_created_at_idx ON public.shorts_library (created_at DESC);

-- Updated_at trigger
CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS trigger AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_updated_at_shorts ON public.shorts_library;
CREATE TRIGGER set_updated_at_shorts
BEFORE UPDATE ON public.shorts_library
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();