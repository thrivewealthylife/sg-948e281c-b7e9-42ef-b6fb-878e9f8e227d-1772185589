-- Drop existing tables if they exist (clean slate)
DROP TABLE IF EXISTS public.pipeline_sessions CASCADE;
DROP TABLE IF EXISTS public.pipelines CASCADE;

-- Create pipelines table
CREATE TABLE public.pipelines (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  type TEXT NOT NULL CHECK (type IN ('daily_routine', 'transformation', 'deep_work', 'custom')),
  pillar_id UUID REFERENCES public.pillars(id) ON DELETE SET NULL,
  steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  estimated_duration_minutes INTEGER DEFAULT 30,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id) ON DELETE CASCADE
);

-- Create pipeline_sessions table
CREATE TABLE public.pipeline_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  pipeline_id UUID NOT NULL REFERENCES public.pipelines(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  current_step_id TEXT NOT NULL,
  current_step_index INTEGER DEFAULT 0,
  started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at TIMESTAMP WITH TIME ZONE,
  state JSONB NOT NULL DEFAULT '{"completed_steps": [], "step_data": {}, "ai_context": []}'::jsonb,
  metadata JSONB DEFAULT '{}'::jsonb
);

-- Enable RLS
ALTER TABLE public.pipelines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pipeline_sessions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for pipelines
CREATE POLICY "Anyone can view active pipelines"
  ON public.pipelines FOR SELECT
  USING (is_active = true);

CREATE POLICY "Admins can manage all pipelines"
  ON public.pipelines FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'owner')
    )
  );

-- RLS Policies for pipeline_sessions
CREATE POLICY "Users view own pipeline sessions"
  ON public.pipeline_sessions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users create own pipeline sessions"
  ON public.pipeline_sessions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users update own pipeline sessions"
  ON public.pipeline_sessions FOR UPDATE
  USING (auth.uid() = user_id);

-- Create indexes for performance
CREATE INDEX idx_pipelines_type ON public.pipelines(type);
CREATE INDEX idx_pipelines_pillar ON public.pipelines(pillar_id);
CREATE INDEX idx_pipelines_active ON public.pipelines(is_active);
CREATE INDEX idx_pipeline_sessions_user ON public.pipeline_sessions(user_id);
CREATE INDEX idx_pipeline_sessions_pipeline ON public.pipeline_sessions(pipeline_id);
CREATE INDEX idx_pipeline_sessions_completed ON public.pipeline_sessions(completed_at);

-- Insert default pipelines
INSERT INTO public.pipelines (name, description, type, estimated_duration_minutes, is_active, steps, created_by)
SELECT 
  'Daily Transformation Routine',
  'Start your day with a powerful sequence of practices to align your mind, emotions, and energy.',
  'daily_routine',
  25,
  true,
  '[
    {
      "id": "step-1",
      "order": 1,
      "type": "meditation",
      "title": "Morning Centering Meditation",
      "description": "Ground yourself and set intentions for the day",
      "duration_minutes": 10,
      "completion_criteria": {"type": "content_completed"}
    },
    {
      "id": "step-2",
      "order": 2,
      "type": "affirmation",
      "title": "Power Affirmations",
      "description": "Declare your truth and align with your highest self",
      "duration_minutes": 5,
      "completion_criteria": {"type": "user_confirm"}
    },
    {
      "id": "step-3",
      "order": 3,
      "type": "visualization",
      "title": "Vision Manifestation",
      "description": "See your goals as already achieved",
      "duration_minutes": 5,
      "completion_criteria": {"type": "content_completed"}
    },
    {
      "id": "step-4",
      "order": 4,
      "type": "reflection",
      "title": "Daily Intention",
      "description": "What is your ONE priority for today?",
      "duration_minutes": 5,
      "ai_prompt": "Help the user clarify their top priority for today and create an actionable plan.",
      "completion_criteria": {"type": "user_confirm"}
    }
  ]'::jsonb,
  (SELECT id FROM auth.users WHERE email = 'maf@thrivewealthylife.com' LIMIT 1)
WHERE EXISTS (SELECT 1 FROM auth.users WHERE email = 'maf@thrivewealthylife.com');

INSERT INTO public.pipelines (name, description, type, estimated_duration_minutes, is_active, steps, created_by)
SELECT 
  'Deep Transformation Journey',
  'A comprehensive journey to identify blocks, gain insights, and create lasting change.',
  'transformation',
  45,
  true,
  '[
    {
      "id": "step-1",
      "order": 1,
      "type": "journaling",
      "title": "Current State Assessment",
      "description": "Where are you right now? What is working and what is not?",
      "duration_minutes": 10,
      "ai_prompt": "Help the user honestly assess their current situation without judgment.",
      "completion_criteria": {"type": "user_confirm"}
    },
    {
      "id": "step-2",
      "order": 2,
      "type": "ai_insight",
      "title": "AI Insight Analysis",
      "description": "Let us analyze patterns and identify opportunities",
      "duration_minutes": 5,
      "ai_prompt": "Based on what the user shared, provide deep insights about patterns, limiting beliefs, and opportunities for growth.",
      "completion_criteria": {"type": "ai_approval"}
    },
    {
      "id": "step-3",
      "order": 3,
      "type": "practice_recommendation",
      "title": "Recommended Practice",
      "description": "Here is a practice to help you shift",
      "duration_minutes": 15,
      "completion_criteria": {"type": "content_completed"}
    },
    {
      "id": "step-4",
      "order": 4,
      "type": "goal_setting",
      "title": "Action Commitments",
      "description": "What specific actions will you take?",
      "duration_minutes": 10,
      "ai_prompt": "Help the user create 3 specific, measurable action commitments based on their insights.",
      "completion_criteria": {"type": "user_confirm"}
    },
    {
      "id": "step-5",
      "order": 5,
      "type": "reflection",
      "title": "Integration & Next Steps",
      "description": "What did you learn? How will you stay accountable?",
      "duration_minutes": 5,
      "ai_prompt": "Help the user integrate their insights and create an accountability plan.",
      "completion_criteria": {"type": "user_confirm"}
    }
  ]'::jsonb,
  (SELECT id FROM auth.users WHERE email = 'maf@thrivewealthylife.com' LIMIT 1)
WHERE EXISTS (SELECT 1 FROM auth.users WHERE email = 'maf@thrivewealthylife.com');