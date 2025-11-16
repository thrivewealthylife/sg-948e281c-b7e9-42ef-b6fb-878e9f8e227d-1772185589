-- Add pillar_id and lesson_id to meditation_library for filtering
ALTER TABLE meditation_library 
ADD COLUMN IF NOT EXISTS pillar_id UUID REFERENCES pillars(id) ON DELETE CASCADE,
ADD COLUMN IF NOT EXISTS lesson_id UUID REFERENCES course_lessons(id) ON DELETE CASCADE;

-- Add pillar_id and lesson_id to affirmation_library
ALTER TABLE affirmation_library 
ADD COLUMN IF NOT EXISTS pillar_id UUID REFERENCES pillars(id) ON DELETE CASCADE,
ADD COLUMN IF NOT EXISTS lesson_id UUID REFERENCES course_lessons(id) ON DELETE CASCADE;

-- Add pillar_id and lesson_id to visualization_library
ALTER TABLE visualization_library 
ADD COLUMN IF NOT EXISTS pillar_id UUID,
ADD COLUMN IF NOT EXISTS lesson_id UUID REFERENCES course_lessons(id) ON DELETE CASCADE;

-- Add pillar_id and lesson_id to gratitude_library
ALTER TABLE gratitude_library 
ADD COLUMN IF NOT EXISTS pillar_id UUID REFERENCES pillars(id) ON DELETE CASCADE,
ADD COLUMN IF NOT EXISTS lesson_id UUID REFERENCES course_lessons(id) ON DELETE CASCADE;

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_meditation_pillar ON meditation_library(pillar_id);
CREATE INDEX IF NOT EXISTS idx_meditation_lesson ON meditation_library(lesson_id);
CREATE INDEX IF NOT EXISTS idx_affirmation_pillar ON affirmation_library(pillar_id);
CREATE INDEX IF NOT EXISTS idx_affirmation_lesson ON affirmation_library(lesson_id);
CREATE INDEX IF NOT EXISTS idx_visualization_pillar ON visualization_library(pillar_id);
CREATE INDEX IF NOT EXISTS idx_visualization_lesson ON visualization_library(lesson_id);
CREATE INDEX IF NOT EXISTS idx_gratitude_pillar ON gratitude_library(pillar_id);
CREATE INDEX IF NOT EXISTS idx_gratitude_lesson ON gratitude_library(lesson_id);