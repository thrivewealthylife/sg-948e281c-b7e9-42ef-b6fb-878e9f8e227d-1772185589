-- Create mood_logs table
CREATE TABLE IF NOT EXISTS public.mood_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    mood TEXT NOT NULL,
    intensity NUMERIC,
    context TEXT,
    source TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.mood_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own mood logs" ON public.mood_logs FOR ALL USING (auth.uid() = user_id);

-- Add billing_interval to profiles table
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS billing_interval TEXT;

-- Create coupons table
CREATE TABLE IF NOT EXISTS public.coupons (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code TEXT NOT NULL UNIQUE,
    discount_type TEXT NOT NULL,
    discount_value NUMERIC NOT NULL,
    expires_at TIMESTAMPTZ,
    max_uses INT,
    used_count INT DEFAULT 0,
    min_purchase_amount NUMERIC,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can view active coupons" ON public.coupons FOR SELECT USING (is_active = true);
CREATE POLICY "Admins can manage coupons" ON public.coupons FOR ALL USING (auth.role() = 'service_role');

-- Create crm_sync_log table
CREATE TABLE IF NOT EXISTS public.crm_sync_log (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    sync_type TEXT NOT NULL,
    status TEXT NOT NULL,
    payload JSONB,
    response JSONB,
    error_message TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.crm_sync_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own crm logs" ON public.crm_sync_log FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can manage crm logs" ON public.crm_sync_log FOR ALL USING (auth.role() = 'service_role');

-- Add missing columns to user_journey_sessions table
ALTER TABLE public.user_journey_sessions ADD COLUMN IF NOT EXISTS messages JSONB;
ALTER TABLE public.user_journey_sessions ADD COLUMN IF NOT EXISTS started_at TIMESTAMPTZ DEFAULT now();

-- Create lesson_practice_content table
CREATE TABLE IF NOT EXISTS public.lesson_practice_content (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lesson_id UUID REFERENCES public.course_lessons(id) ON DELETE CASCADE,
    practice_id UUID NOT NULL,
    practice_type TEXT NOT NULL,
    sequence INTEGER,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.lesson_practice_content ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can view lesson practice content" ON public.lesson_practice_content FOR SELECT USING (true);
CREATE POLICY "Admins can manage lesson practice content" ON public.lesson_practice_content FOR ALL USING (auth.role() = 'service_role');

-- Create user_practice_history table
CREATE TABLE IF NOT EXISTS public.user_practice_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    practice_id UUID NOT NULL,
    practice_type TEXT NOT NULL,
    completed_at TIMESTAMPTZ DEFAULT NOW(),
    notes TEXT
);
ALTER TABLE public.user_practice_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own practice history" ON public.user_practice_history FOR ALL USING (auth.uid() = user_id);

-- Alter visualization_library table
ALTER TABLE public.visualization_library ADD COLUMN IF NOT EXISTS audio_url TEXT;