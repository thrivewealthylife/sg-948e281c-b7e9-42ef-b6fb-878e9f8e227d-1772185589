-- Drop all policies on voice_profiles
DROP POLICY IF EXISTS "Anyone can view voice profiles" ON voice_profiles;
DROP POLICY IF EXISTS "Admins can manage voice profiles" ON voice_profiles;