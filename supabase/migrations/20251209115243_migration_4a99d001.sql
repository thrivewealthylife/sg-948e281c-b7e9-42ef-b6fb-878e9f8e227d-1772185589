-- Drop existing policies on voice_profiles
DROP POLICY IF EXISTS "Admins can manage voice profiles" ON voice_profiles;

-- Create new policies that check the profiles table for admin role
CREATE POLICY "Admins can view voice profiles" 
ON voice_profiles FOR SELECT 
TO public
USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role IN ('admin', 'super_admin')
  )
);

CREATE POLICY "Admins can insert voice profiles" 
ON voice_profiles FOR INSERT 
TO public
WITH CHECK (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role IN ('admin', 'super_admin')
  )
);

CREATE POLICY "Admins can update voice profiles" 
ON voice_profiles FOR UPDATE 
TO public
USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role IN ('admin', 'super_admin')
  )
);

CREATE POLICY "Admins can delete voice profiles" 
ON voice_profiles FOR DELETE 
TO public
USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role IN ('admin', 'super_admin')
  )
);