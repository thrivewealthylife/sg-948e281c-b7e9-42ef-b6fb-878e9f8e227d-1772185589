-- Step 3: Create new simplified voice_profiles table (one voice per language+gender)
CREATE TABLE IF NOT EXISTS voice_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  language TEXT NOT NULL,
  gender TEXT NOT NULL,
  voice_id TEXT NOT NULL,
  voice_name TEXT NOT NULL,
  voice_description TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Unique constraint: one voice per language+gender
  UNIQUE(language, gender)
);

-- Enable RLS
ALTER TABLE voice_profiles ENABLE ROW LEVEL SECURITY;

-- Public read policy
CREATE POLICY "Anyone can view voice profiles" ON voice_profiles
  FOR SELECT USING (true);

-- Admin write policy
CREATE POLICY "Admins can manage voice profiles" ON voice_profiles
  FOR ALL USING (
    auth.jwt() ->> 'role' = 'admin' OR 
    auth.jwt() ->> 'role' = 'owner'
  );