-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to check if the current user is an admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
END;
$$;

-- Create content_categories table
CREATE TABLE IF NOT EXISTS public.content_categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL UNIQUE,
  cover_image_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Trigger to automatically update updated_at on table content_categories
DROP TRIGGER IF EXISTS on_content_categories_updated ON public.content_categories;
CREATE TRIGGER on_content_categories_updated
  BEFORE UPDATE ON public.content_categories
  FOR EACH ROW
  EXECUTE PROCEDURE public.handle_updated_at();

-- RLS for content_categories
ALTER TABLE public.content_categories ENABLE ROW LEVEL SECURITY;

-- Policies for content_categories
DROP POLICY IF EXISTS "Allow all access to admins" ON public.content_categories;
CREATE POLICY "Allow all access to admins" ON public.content_categories
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Allow read access to authenticated users" ON public.content_categories;
CREATE POLICY "Allow read access to authenticated users" ON public.content_categories
  FOR SELECT
  USING (auth.role() = 'authenticated');

-- Insert the new subcategories from the prompt
INSERT INTO public.content_categories (name)
VALUES
  ('Stress Relief'),
  ('Self-Confidence'),
  ('Self-Love'),
  ('Abundance'),
  ('Healing'),
  ('Manifestation')
ON CONFLICT (name) DO NOTHING;