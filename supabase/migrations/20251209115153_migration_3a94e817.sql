-- Drop all existing policies on voice_profiles
DROP POLICY IF EXISTS "Anyone can view voice profiles" ON voice_profiles;
DROP POLICY IF EXISTS "Admins can insert voice profiles" ON voice_profiles;
DROP POLICY IF EXISTS "Admins can update voice profiles" ON voice_profiles;
DROP POLICY IF EXISTS "Admins can delete voice profiles" ON voice_profiles;
DROP POLICY IF EXISTS "Users can view their own records" ON voice_profiles;
DROP POLICY IF EXISTS "Users can insert their own records" ON voice_profiles;
DROP POLICY IF EXISTS "Users can update their own records" ON voice_profiles;
DROP POLICY IF EXISTS "Users can delete their own records" ON voice_profiles;