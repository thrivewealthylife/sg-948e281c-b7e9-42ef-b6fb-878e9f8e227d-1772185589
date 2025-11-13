-- Step 1: Add program structure fields to content libraries
-- These allow us to organize content into structured programs

-- Add program fields to meditation_library
ALTER TABLE meditation_library
ADD COLUMN IF NOT EXISTS program_id TEXT,
ADD COLUMN IF NOT EXISTS module_number INTEGER,
ADD COLUMN IF NOT EXISTS sequence_order INTEGER,
ADD COLUMN IF NOT EXISTS program_week INTEGER,
ADD COLUMN IF NOT EXISTS program_day INTEGER,
ADD COLUMN IF NOT EXISTS prerequisites JSONB DEFAULT '[]'::jsonb;

-- Add program fields to affirmation_library
ALTER TABLE affirmation_library
ADD COLUMN IF NOT EXISTS program_id TEXT,
ADD COLUMN IF NOT EXISTS module_number INTEGER,
ADD COLUMN IF NOT EXISTS sequence_order INTEGER,
ADD COLUMN IF NOT EXISTS program_week INTEGER,
ADD COLUMN IF NOT EXISTS program_day INTEGER,
ADD COLUMN IF NOT EXISTS prerequisites JSONB DEFAULT '[]'::jsonb;

-- Add program fields to gratitude_library
ALTER TABLE gratitude_library
ADD COLUMN IF NOT EXISTS program_id TEXT,
ADD COLUMN IF NOT EXISTS module_number INTEGER,
ADD COLUMN IF NOT EXISTS sequence_order INTEGER,
ADD COLUMN IF NOT EXISTS program_week INTEGER,
ADD COLUMN IF NOT EXISTS program_day INTEGER,
ADD COLUMN IF NOT EXISTS prerequisites JSONB DEFAULT '[]'::jsonb;

-- Step 2: Create programs table (master program definitions)
CREATE TABLE IF NOT EXISTS programs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  total_modules INTEGER NOT NULL DEFAULT 0,
  total_weeks INTEGER NOT NULL DEFAULT 0,
  program_type TEXT NOT NULL DEFAULT 'structured', -- structured, flexible, challenge
  is_active BOOLEAN NOT NULL DEFAULT true,
  auto_enroll_on_signup BOOLEAN NOT NULL DEFAULT false,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Step 3: Create program_enrollments table
CREATE TABLE IF NOT EXISTS program_enrollments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  program_id UUID NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
  enrolled_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  target_completion_date TIMESTAMP WITH TIME ZONE,
  current_module INTEGER DEFAULT 1,
  current_week INTEGER DEFAULT 1,
  current_day INTEGER DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'active', -- active, paused, completed, cancelled
  completion_percentage DECIMAL(5,2) DEFAULT 0.00,
  last_activity_date TIMESTAMP WITH TIME ZONE,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, program_id)
);

-- Step 4: Create module_completions table
CREATE TABLE IF NOT EXISTS module_completions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  program_id UUID NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
  enrollment_id UUID NOT NULL REFERENCES program_enrollments(id) ON DELETE CASCADE,
  content_id UUID NOT NULL, -- references content_library items
  content_type TEXT NOT NULL, -- meditation, affirmation, gratitude, etc.
  module_number INTEGER NOT NULL,
  week_number INTEGER,
  day_number INTEGER,
  completed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completion_source TEXT NOT NULL DEFAULT 'manual', -- guided, recorded, manual
  session_duration INTEGER, -- in seconds
  noem_session_id TEXT, -- reference to Noem session
  notes TEXT,
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Step 5: Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_program_enrollments_user_id ON program_enrollments(user_id);
CREATE INDEX IF NOT EXISTS idx_program_enrollments_program_id ON program_enrollments(program_id);
CREATE INDEX IF NOT EXISTS idx_program_enrollments_status ON program_enrollments(status);

CREATE INDEX IF NOT EXISTS idx_module_completions_user_id ON module_completions(user_id);
CREATE INDEX IF NOT EXISTS idx_module_completions_enrollment_id ON module_completions(enrollment_id);
CREATE INDEX IF NOT EXISTS idx_module_completions_program_id ON module_completions(program_id);
CREATE INDEX IF NOT EXISTS idx_module_completions_completed_at ON module_completions(completed_at);

-- Step 6: Enable RLS on new tables
ALTER TABLE programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE program_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE module_completions ENABLE ROW LEVEL SECURITY;

-- Step 7: Create RLS policies

-- Programs: Public read, admin write
CREATE POLICY "Anyone can view active programs" ON programs
  FOR SELECT USING (is_active = true);

CREATE POLICY "Admins can manage programs" ON programs
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Program enrollments: Users can view/manage their own
CREATE POLICY "Users can view their own enrollments" ON program_enrollments
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own enrollments" ON program_enrollments
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own enrollments" ON program_enrollments
  FOR UPDATE USING (auth.uid() = user_id);

-- Module completions: Users can view/create their own
CREATE POLICY "Users can view their own completions" ON module_completions
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own completions" ON module_completions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Step 8: Insert the 6 Pillar Program definition
INSERT INTO programs (name, slug, description, total_modules, total_weeks, program_type, is_active, auto_enroll_on_signup)
VALUES (
  '6 Pillar Transformation Program',
  'six-pillar-program',
  'A comprehensive 6-week transformation program covering Mindset Mastery, Energy Optimization, Emotional Liberation, Belief Transformation, Vibrational Alignment, and Manifestation Mastery',
  42, -- 7 days × 6 weeks
  6,
  'structured',
  true,
  true
)
ON CONFLICT (slug) DO NOTHING;

-- Step 9: Create a function to auto-enroll users in programs marked for auto-enrollment
CREATE OR REPLACE FUNCTION auto_enroll_user_in_programs()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO program_enrollments (user_id, program_id, enrolled_at, status)
  SELECT NEW.id, p.id, NOW(), 'active'
  FROM programs p
  WHERE p.auto_enroll_on_signup = true AND p.is_active = true
  ON CONFLICT (user_id, program_id) DO NOTHING;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 10: Create trigger for auto-enrollment on new user creation
DROP TRIGGER IF EXISTS trigger_auto_enroll_programs ON profiles;
CREATE TRIGGER trigger_auto_enroll_programs
  AFTER INSERT ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION auto_enroll_user_in_programs();