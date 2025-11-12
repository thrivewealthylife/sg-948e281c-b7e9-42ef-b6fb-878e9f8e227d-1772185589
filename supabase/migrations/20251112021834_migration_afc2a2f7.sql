CREATE TABLE IF NOT EXISTS shorts_library (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      type TEXT NOT NULL DEFAULT 'message' CHECK (type IN ('video','message','affirmation')),
      title TEXT,
      message TEXT,
      author TEXT,
      image_url TEXT,
      video_url TEXT,
      duration TEXT,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      display_order INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    ALTER TABLE shorts_library ENABLE ROW LEVEL SECURITY;

    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = 'public' AND tablename = 'shorts_library' AND policyname = 'Anyone can view records'
      ) THEN
        CREATE POLICY "Anyone can view records" ON shorts_library FOR SELECT USING (true);
      END IF;

      IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = 'public' AND tablename = 'shorts_library' AND policyname = 'Users can insert records'
      ) THEN
        CREATE POLICY "Users can insert records" ON shorts_library FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
      END IF;

      IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = 'public' AND tablename = 'shorts_library' AND policyname = 'Users can update records'
      ) THEN
        CREATE POLICY "Users can update records" ON shorts_library FOR UPDATE USING (auth.uid() IS NOT NULL);
      END IF;

      IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = 'public' AND tablename = 'shorts_library' AND policyname = 'Users can delete records'
      ) THEN
        CREATE POLICY "Users can delete records" ON shorts_library FOR DELETE USING (auth.uid() IS NOT NULL);
      END IF;
    END
    $$;

    CREATE INDEX IF NOT EXISTS shorts_library_display_order_idx ON shorts_library (display_order ASC);
    CREATE INDEX IF NOT EXISTS shorts_library_is_active_idx ON shorts_library (is_active);