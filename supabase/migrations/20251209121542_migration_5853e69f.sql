-- Create DELETE policy for admins
CREATE POLICY "voice_profiles_delete_policy"
ON voice_profiles
FOR DELETE
USING (
  EXISTS (
    SELECT 1 
    FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'admin'
  )
);