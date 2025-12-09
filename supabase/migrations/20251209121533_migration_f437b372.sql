-- Create INSERT policy for admins using EXISTS subquery
CREATE POLICY "voice_profiles_insert_policy"
ON voice_profiles
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 
    FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'admin'
  )
);