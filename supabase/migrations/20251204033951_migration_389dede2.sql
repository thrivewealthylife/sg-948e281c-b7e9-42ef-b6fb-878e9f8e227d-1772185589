-- Drop the problematic admin policies that check JWT metadata directly
DROP POLICY IF EXISTS admin_view_all_profiles ON profiles;
DROP POLICY IF EXISTS admin_update_all_profiles ON profiles;

-- Recreate them using the safe is_admin() function instead
CREATE POLICY admin_view_all_profiles ON profiles
  FOR SELECT
  USING ((auth.uid() = id) OR is_admin());

CREATE POLICY admin_update_all_profiles ON profiles
  FOR UPDATE
  USING ((auth.uid() = id) OR is_admin());