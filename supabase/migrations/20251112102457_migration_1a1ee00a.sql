-- Ensure conflict target exists for upsert
    CREATE UNIQUE INDEX IF NOT EXISTS pricing_plans_plan_type_key ON public.pricing_plans (plan_type);

    -- Enable RLS (no-op if already enabled)
    ALTER TABLE public.pricing_plans ENABLE ROW LEVEL SECURITY;

    -- Allow admins to SELECT pricing plans (needed for .select() after upsert)
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE schemaname = 'public' AND tablename = 'pricing_plans' AND policyname = 'Admins can view pricing plans'
      ) THEN
        CREATE POLICY "Admins can view pricing plans"
          ON public.pricing_plans FOR SELECT
          USING (
            EXISTS (
              SELECT 1 FROM public.profiles p
              WHERE p.id = auth.uid() AND p.role = 'admin'
            )
          );
      END IF;
    END$$;

    -- Optional public read of active plans
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE schemaname = 'public' AND tablename = 'pricing_plans' AND policyname = 'Anyone can view active pricing plans'
      ) THEN
        CREATE POLICY "Anyone can view active pricing plans"
          ON public.pricing_plans FOR SELECT
          USING (is_active = true);
      END IF;
    END$$;

    -- INSERT policy for admins (required for upsert when row does not exist)
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE schemaname = 'public' AND tablename = 'pricing_plans' AND policyname = 'Admins can insert pricing plans'
      ) THEN
        CREATE POLICY "Admins can insert pricing plans"
          ON public.pricing_plans FOR INSERT
          WITH CHECK (
            EXISTS (
              SELECT 1 FROM public.profiles p
              WHERE p.id = auth.uid() AND p.role = 'admin'
            )
          );
      END IF;
    END$$;

    -- Ensure admins can UPDATE pricing plans (safe add-if-missing)
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE schemaname = 'public' AND tablename = 'pricing_plans' AND policyname = 'Admins can update pricing plans'
      ) THEN
        CREATE POLICY "Admins can update pricing plans"
          ON public.pricing_plans FOR UPDATE
          USING (
            EXISTS (
              SELECT 1 FROM public.profiles p
              WHERE p.id = auth.uid() AND p.role = 'admin'
            )
          )
          WITH CHECK (
            EXISTS (
              SELECT 1 FROM public.profiles p
              WHERE p.id = auth.uid() AND p.role = 'admin'
            )
          );
      END IF;
    END$$;