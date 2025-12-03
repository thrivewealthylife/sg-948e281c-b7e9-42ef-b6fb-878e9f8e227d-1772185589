-- For admin access, we'll use a simpler approach:
-- Store admin status in auth.users metadata (user_metadata or raw_user_meta_data)
-- Then check that metadata directly in policies without querying profiles

-- Create admin policies that check JWT claims instead of profiles table
CREATE POLICY "admin_view_all_profiles" ON profiles
  FOR SELECT
  USING (
    auth.uid() = id 
    OR 
    (auth.jwt() -> 'user_metadata' ->> 'role' IN ('admin', 'super_admin'))
    OR
    (auth.jwt() -> 'app_metadata' ->> 'role' IN ('admin', 'super_admin'))
  );

CREATE POLICY "admin_update_all_profiles" ON profiles
  FOR UPDATE
  USING (
    auth.uid() = id 
    OR 
    (auth.jwt() -> 'user_metadata' ->> 'role' IN ('admin', 'super_admin'))
    OR
    (auth.jwt() -> 'app_metadata' ->> 'role' IN ('admin', 'super_admin'))
  );