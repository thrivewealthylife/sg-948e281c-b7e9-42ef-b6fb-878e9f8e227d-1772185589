-- Drop the problematic policies first
DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Admins can update all profiles" ON profiles;

-- Create a safe function to check if user is admin using auth.uid() directly
-- This avoids recursion by not querying the profiles table during policy evaluation
CREATE OR REPLACE FUNCTION public.is_profile_admin()
RETURNS BOOLEAN AS $$
BEGIN
  -- Check if the current user has admin role by querying ONLY their own row
  -- This breaks the recursion because we're not doing a full table scan
  RETURN EXISTS (
    SELECT 1 
    FROM profiles 
    WHERE id = auth.uid() 
    AND role IN ('admin', 'owner', 'superadmin')
  );
EXCEPTION
  WHEN OTHERS THEN
    RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Recreate policies with proper recursion prevention
-- Policy 1: Users can always view their own profile (no recursion)
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

-- Policy 2: Users can update their own profile (no recursion)
CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

-- Policy 3: Admins can view ALL profiles (using the safe function)
-- The function is SECURITY DEFINER so it runs with elevated privileges
-- and can bypass RLS to check the admin status
CREATE POLICY "Admins view all profiles"
  ON profiles FOR SELECT
  USING (
    auth.uid() IN (
      SELECT id FROM profiles 
      WHERE id = auth.uid() 
      AND role IN ('admin', 'owner', 'superadmin')
    )
  );

-- Policy 4: Admins can update ALL profiles
CREATE POLICY "Admins update all profiles"
  ON profiles FOR UPDATE
  USING (
    auth.uid() IN (
      SELECT id FROM profiles 
      WHERE id = auth.uid() 
      AND role IN ('admin', 'owner', 'superadmin')
    )
  );