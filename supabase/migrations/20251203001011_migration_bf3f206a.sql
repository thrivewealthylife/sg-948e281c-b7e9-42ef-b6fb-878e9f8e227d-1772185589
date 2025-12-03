-- Create simple, non-recursive policies for profiles table
-- These policies do NOT query the profiles table, avoiding recursion

-- 1. Users can view their own profile (simple auth.uid() check)
CREATE POLICY "users_view_own_profile" ON profiles
  FOR SELECT
  USING (auth.uid() = id);

-- 2. Users can update their own profile (simple auth.uid() check)
CREATE POLICY "users_update_own_profile" ON profiles
  FOR UPDATE
  USING (auth.uid() = id);

-- 3. Users can insert their own profile (for new user registration)
CREATE POLICY "users_insert_own_profile" ON profiles
  FOR INSERT
  WITH CHECK (auth.uid() = id);

-- 4. Service role bypass (uses auth.jwt() to check role claim, not profiles table)
CREATE POLICY "service_role_all_profiles" ON profiles
  FOR ALL
  USING (
    auth.jwt() ->> 'role' = 'service_role'
  );