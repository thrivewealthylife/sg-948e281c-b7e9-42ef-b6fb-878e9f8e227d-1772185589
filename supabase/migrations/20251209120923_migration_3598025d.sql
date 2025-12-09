-- Create SELECT policy (anyone can read)
CREATE POLICY "Anyone can view voice profiles"
ON voice_profiles
FOR SELECT
USING (true);