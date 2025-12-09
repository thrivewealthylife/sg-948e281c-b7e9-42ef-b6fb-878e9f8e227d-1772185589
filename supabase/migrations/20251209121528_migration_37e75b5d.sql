-- Create simple SELECT policy (public read)
CREATE POLICY "voice_profiles_select_policy"
ON voice_profiles
FOR SELECT
USING (true);