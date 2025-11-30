-- Create helper function to check for admin role
CREATE OR REPLACE FUNCTION is_admin(user_id uuid)
RETURNS boolean AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles WHERE id = user_id AND role IN ('admin', 'owner', 'superadmin')
  );
$$ LANGUAGE sql SECURITY DEFINER;

-- 1. Create user_practice_history table
CREATE TABLE IF NOT EXISTS public.user_practice_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    practice_id UUID NOT NULL,
    practice_type TEXT NOT NULL,
    practiced_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    metadata JSONB
);

ALTER TABLE public.user_practice_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own practice history" ON public.user_practice_history;
CREATE POLICY "Users can view their own practice history" ON public.user_practice_history
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own practice history" ON public.user_practice_history;
CREATE POLICY "Users can insert their own practice history" ON public.user_practice_history
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- 2. Alter user_progress table
ALTER TABLE public.user_progress
ADD COLUMN IF NOT EXISTS streak_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS total_sessions INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS last_practice_date TIMESTAMPTZ;

-- 3. Create lesson_practice_content table
CREATE TABLE IF NOT EXISTS public.lesson_practice_content (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lesson_id UUID NOT NULL REFERENCES public.course_lessons(id) ON DELETE CASCADE,
    practice_id UUID NOT NULL,
    practice_type TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add unique constraint to prevent duplicates
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'lesson_practice_unique' AND conrelid = 'public.lesson_practice_content'::regclass
    ) THEN
        ALTER TABLE public.lesson_practice_content
        ADD CONSTRAINT lesson_practice_unique UNIQUE (lesson_id, practice_id, practice_type);
    END IF;
END;
$$;


ALTER TABLE public.lesson_practice_content ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view lesson practice content" ON public.lesson_practice_content;
CREATE POLICY "Public can view lesson practice content" ON public.lesson_practice_content FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins can manage lesson practice content" ON public.lesson_practice_content;
CREATE POLICY "Admins can manage lesson practice content" ON public.lesson_practice_content FOR ALL USING (is_admin(auth.uid()));