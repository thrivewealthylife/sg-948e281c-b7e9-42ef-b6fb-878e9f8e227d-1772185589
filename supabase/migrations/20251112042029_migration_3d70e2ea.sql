-- Create habits table
CREATE TABLE IF NOT EXISTS habits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  category TEXT,
  pillar_id UUID REFERENCES pillars(id) ON DELETE SET NULL,
  frequency TEXT NOT NULL DEFAULT 'daily', -- 'daily', 'weekly', 'custom'
  target_count INTEGER DEFAULT 1, -- How many times per frequency period
  current_streak INTEGER DEFAULT 0,
  longest_streak INTEGER DEFAULT 0,
  total_completions INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  reminder_time TIME,
  reminder_enabled BOOLEAN DEFAULT false,
  color TEXT DEFAULT '#3b82f6', -- For UI customization
  icon TEXT, -- Icon name for display
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create habit_completions table to track individual completions
CREATE TABLE IF NOT EXISTS habit_completions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  habit_id UUID NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  completed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_habits_user_id ON habits(user_id);
CREATE INDEX IF NOT EXISTS idx_habits_pillar_id ON habits(pillar_id);
CREATE INDEX IF NOT EXISTS idx_habits_is_active ON habits(is_active);
CREATE INDEX IF NOT EXISTS idx_habit_completions_habit_id ON habit_completions(habit_id);
CREATE INDEX IF NOT EXISTS idx_habit_completions_user_id ON habit_completions(user_id);
CREATE INDEX IF NOT EXISTS idx_habit_completions_completed_at ON habit_completions(completed_at);

-- Enable RLS
ALTER TABLE habits ENABLE ROW LEVEL SECURITY;
ALTER TABLE habit_completions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for habits table
CREATE POLICY "Users can view their own habits" 
  ON habits FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own habits" 
  ON habits FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own habits" 
  ON habits FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own habits" 
  ON habits FOR DELETE 
  USING (auth.uid() = user_id);

-- RLS Policies for habit_completions table
CREATE POLICY "Users can view their own completions" 
  ON habit_completions FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own completions" 
  ON habit_completions FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own completions" 
  ON habit_completions FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own completions" 
  ON habit_completions FOR DELETE 
  USING (auth.uid() = user_id);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_habits_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for updated_at
CREATE TRIGGER habits_updated_at_trigger
  BEFORE UPDATE ON habits
  FOR EACH ROW
  EXECUTE FUNCTION update_habits_updated_at();

-- Create function to update streak and stats when completing a habit
CREATE OR REPLACE FUNCTION update_habit_stats()
RETURNS TRIGGER AS $$
DECLARE
  last_completion_date DATE;
  current_date_utc DATE;
BEGIN
  current_date_utc := CURRENT_DATE;
  
  -- Get the last completion date before this one
  SELECT DATE(completed_at) INTO last_completion_date
  FROM habit_completions
  WHERE habit_id = NEW.habit_id 
    AND id != NEW.id
  ORDER BY completed_at DESC
  LIMIT 1;
  
  -- Update habit statistics
  UPDATE habits
  SET 
    total_completions = total_completions + 1,
    current_streak = CASE
      WHEN last_completion_date IS NULL THEN 1
      WHEN last_completion_date = current_date_utc THEN current_streak
      WHEN last_completion_date = current_date_utc - INTERVAL '1 day' THEN current_streak + 1
      ELSE 1
    END,
    longest_streak = GREATEST(
      longest_streak,
      CASE
        WHEN last_completion_date IS NULL THEN 1
        WHEN last_completion_date = current_date_utc THEN current_streak
        WHEN last_completion_date = current_date_utc - INTERVAL '1 day' THEN current_streak + 1
        ELSE 1
      END
    )
  WHERE id = NEW.habit_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for habit stats
CREATE TRIGGER habit_completion_stats_trigger
  AFTER INSERT ON habit_completions
  FOR EACH ROW
  EXECUTE FUNCTION update_habit_stats();