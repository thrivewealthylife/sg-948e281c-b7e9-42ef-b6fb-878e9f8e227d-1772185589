-- Create pipelines table
CREATE TABLE IF NOT EXISTS public.pipelines (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  type TEXT NOT NULL CHECK (type IN ('daily_routine', 'transformation', 'deep_work', 'custom')),
  pillar_id UUID REFERENCES public.pillars(id) ON DELETE SET NULL,
  steps JSONB NOT NULL DEFAULT '[]',
  estimated_duration_minutes INTEGER,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create pipeline_sessions table
CREATE TABLE IF NOT EXISTS public.pipeline_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  pipeline_id UUID NOT NULL REFERENCES public.pipelines(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  current_step_id TEXT NOT NULL,
  current_step_index INTEGER NOT NULL DEFAULT 0,
  started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at TIMESTAMP WITH TIME ZONE,
  state JSONB NOT NULL DEFAULT '{"completed_steps": [], "step_data": {}, "ai_context": []}',
  metadata JSONB DEFAULT '{}'
);

-- Enable RLS
ALTER TABLE public.pipelines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pipeline_sessions ENABLE ROW LEVEL SECURITY;

-- Pipelines policies (admin only can create/edit, everyone can view active)
CREATE POLICY "Anyone can view active pipelines"
  ON public.pipelines FOR SELECT
  USING (is_active = true);

CREATE POLICY "Admins can manage pipelines"
  ON public.pipelines FOR ALL
  USING (is_admin(auth.uid()));

-- Pipeline sessions policies (users can manage their own)
CREATE POLICY "Users can view their own sessions"
  ON public.pipeline_sessions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own sessions"
  ON public.pipeline_sessions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own sessions"
  ON public.pipeline_sessions FOR UPDATE
  USING (auth.uid() = user_id);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_pipelines_type ON public.pipelines(type);
CREATE INDEX IF NOT EXISTS idx_pipelines_pillar_id ON public.pipelines(pillar_id);
CREATE INDEX IF NOT EXISTS idx_pipeline_sessions_user_id ON public.pipeline_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_pipeline_sessions_pipeline_id ON public.pipeline_sessions(pipeline_id);
CREATE INDEX IF NOT EXISTS idx_pipeline_sessions_completed ON public.pipeline_sessions(completed_at) WHERE completed_at IS NULL;