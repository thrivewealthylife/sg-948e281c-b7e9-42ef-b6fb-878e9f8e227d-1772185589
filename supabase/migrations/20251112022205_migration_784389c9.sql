CREATE TABLE IF NOT EXISTS shorts_library (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  type TEXT NOT NULL CHECK (type IN ('video','message','affirmation')),
  title TEXT,
  message TEXT,
  author TEXT,
  image_url TEXT,
  video_url TEXT,
  duration TEXT,
  category TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ
);

ALTER TABLE shorts_library ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' AND tablename = 'shorts_library' AND policyname = 'Anyone can view shorts'
  ) THEN
    CREATE POLICY "Anyone can view shorts" ON shorts_library FOR SELECT USING (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' AND tablename = 'shorts_library' AND policyname = 'Authenticated can insert shorts'
  ) THEN
    CREATE POLICY "Authenticated can insert shorts" ON shorts_library FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' AND tablename = 'shorts_library' AND policyname = 'Authenticated can update shorts'
  ) THEN
    CREATE POLICY "Authenticated can update shorts" ON shorts_library FOR UPDATE USING (auth.uid() IS NOT NULL);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' AND tablename = 'shorts_library' AND policyname = 'Authenticated can delete shorts'
  ) THEN
    CREATE POLICY "Authenticated can delete shorts" ON shorts_library FOR DELETE USING (auth.uid() IS NOT NULL);
  END IF;
END
$$;

CREATE INDEX IF NOT EXISTS idx_shorts_active_order ON shorts_library (is_active, display_order);
CREATE INDEX IF NOT EXISTS idx_shorts_type ON shorts_library (type);