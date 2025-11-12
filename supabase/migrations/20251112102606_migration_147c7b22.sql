-- Ensure conflict target exists for upsert
CREATE UNIQUE INDEX IF NOT EXISTS pricing_plans_plan_type_key ON pricing_plans (plan_type);

-- Make sure RLS is enabled (safe if already enabled)
ALTER TABLE pricing_plans ENABLE ROW LEVEL SECURITY;

-- INSERT policy for admins (allows creating new plan rows via upsert)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
      AND tablename = 'pricing_plans' 
      AND policyname = 'Admins can insert pricing plans'
  ) THEN
    CREATE POLICY "Admins can insert pricing plans"
      ON pricing_plans FOR INSERT
      WITH CHECK (
        EXISTS (
          SELECT 1
          FROM public.profiles p
          WHERE p.id = auth.uid() AND p.role = 'admin'
        )
      );
  END IF;
END$$;

-- UPDATE policy for admins (allows updating any plan rows)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
      AND tablename = 'pricing_plans' 
      AND policyname = 'Admins can update pricing plans'
  ) THEN
    CREATE POLICY "Admins can update pricing plans"
      ON pricing_plans FOR UPDATE
      USING (
        EXISTS (
          SELECT 1
          FROM public.profiles p
          WHERE p.id = auth.uid() AND p.role = 'admin'
        )
      )
      WITH CHECK (
        EXISTS (
          SELECT 1
          FROM public.profiles p
          WHERE p.id = auth.uid() AND p.role = 'admin'
        )
      );
  END IF;
END$$;

-- Optional: Admins can select all pricing rows (even inactive)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
      AND tablename = 'pricing_plans' 
      AND policyname = 'Admins can view pricing plans'
  ) THEN
    CREATE POLICY "Admins can view pricing plans"
      ON pricing_plans FOR SELECT
      USING (
        EXISTS (
          SELECT 1
          FROM public.profiles p
          WHERE p.id = auth.uid() AND p.role = 'admin'
        )
      );
  END IF;
END$$;