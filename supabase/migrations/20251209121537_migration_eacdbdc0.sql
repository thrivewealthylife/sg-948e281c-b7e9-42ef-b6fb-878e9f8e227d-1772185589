-- Create UPDATE policy for admins
CREATE POLICY "voice_profiles_update_policy"
ON voice_profiles
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 
    FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'admin'
  )
);