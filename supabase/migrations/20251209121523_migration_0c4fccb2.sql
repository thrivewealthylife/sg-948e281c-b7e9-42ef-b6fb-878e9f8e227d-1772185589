-- Drop ALL existing policies first
DROP POLICY IF EXISTS "Anyone can view voice profiles" ON voice_profiles;
DROP POLICY IF EXISTS "Admins can manage voice profiles" ON voice_profiles;
DROP POLICY IF EXISTS "Admins can insert voice profiles" ON voice_profiles;
DROP POLICY IF EXISTS "Admins can update voice profiles" ON voice_profiles;
DROP POLICY IF EXISTS "Admins can delete voice profiles" ON voice_profiles;