-- =====================================================
-- USER AUTHENTICATION & AUTHORIZATION SYSTEM
-- =====================================================
-- This migration validates user login flow, sets up
-- proper authorization with RLS policies, and enables
-- role-based access control
-- =====================================================

-- 1. ENSURE PROFILES TABLE HAS PROPER ROLE COLUMN
-- =====================================================
-- The role column should use an ENUM type for data integrity
DO $$ 
BEGIN
  -- Create role enum if it doesn't exist
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
    CREATE TYPE user_role AS ENUM ('user', 'premium', 'admin', 'owner', 'superadmin');
  END IF;
END $$;

-- Ensure role column exists and uses the enum type
DO $$
BEGIN
  -- Check if role column exists
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'profiles' AND column_name = 'role'
  ) THEN
    -- If it exists but isn't using the enum, we need to convert it
    -- First, add a temporary column
    ALTER TABLE profiles ADD COLUMN IF NOT EXISTS role_temp user_role;
    
    -- Copy data with validation
    UPDATE profiles SET role_temp = CASE
      WHEN LOWER(TRIM(role::TEXT)) = 'admin' THEN 'admin'::user_role
      WHEN LOWER(TRIM(role::TEXT)) = 'owner' THEN 'owner'::user_role
      WHEN LOWER(TRIM(role::TEXT)) = 'superadmin' THEN 'superadmin'::user_role
      WHEN LOWER(TRIM(role::TEXT)) = 'premium' THEN 'premium'::user_role
      ELSE 'user'::user_role
    END WHERE role_temp IS NULL;
    
    -- Drop old column and rename temp
    ALTER TABLE profiles DROP COLUMN IF EXISTS role CASCADE;
    ALTER TABLE profiles RENAME COLUMN role_temp TO role;
  ELSE
    -- Column doesn't exist, create it
    ALTER TABLE profiles ADD COLUMN role user_role DEFAULT 'user'::user_role NOT NULL;
  END IF;
END $$;

-- 2. ADD DEFAULT ROLE CONSTRAINT
-- =====================================================
ALTER TABLE profiles 
  ALTER COLUMN role SET DEFAULT 'user'::user_role,
  ALTER COLUMN role SET NOT NULL;

-- 3. CREATE FUNCTION TO AUTO-ASSIGN ROLE ON USER CREATION
-- =====================================================
CREATE OR REPLACE FUNCTION public.handle_new_user_role()
RETURNS TRIGGER AS $$
BEGIN
  -- Set default role if not provided
  IF NEW.role IS NULL THEN
    NEW.role := 'user'::user_role;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. CREATE TRIGGER FOR AUTO-ROLE ASSIGNMENT
-- =====================================================
DROP TRIGGER IF EXISTS on_profile_created_set_role ON profiles;
CREATE TRIGGER on_profile_created_set_role
  BEFORE INSERT ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user_role();

-- 5. VALIDATE EXISTING USER ROLES
-- =====================================================
-- Ensure all existing users have valid roles
UPDATE profiles 
SET role = 'user'::user_role 
WHERE role IS NULL;

-- 6. ADD RLS POLICIES FOR ROLE-BASED ACCESS
-- =====================================================

-- Enable RLS on profiles table (if not already enabled)
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Drop existing policies that might conflict
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Admins can update all profiles" ON profiles;

-- Users can view their own profile
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT
  USING (auth.uid() = id);

-- Users can update their own profile (but not role)
CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (
    auth.uid() = id 
    AND role = (SELECT role FROM profiles WHERE id = auth.uid())
  );

-- Admins can view all profiles
CREATE POLICY "Admins can view all profiles" ON profiles
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role IN ('admin', 'owner', 'superadmin')
    )
  );

-- Only superadmins can update roles
CREATE POLICY "Superadmins can update roles" ON profiles
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role = 'superadmin'
    )
  );

-- 7. CREATE ROLE MANAGEMENT AUDIT TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS role_change_audit (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  changed_by UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  old_role user_role,
  new_role user_role NOT NULL,
  reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on audit table
ALTER TABLE role_change_audit ENABLE ROW LEVEL SECURITY;

-- Only admins can view audit log
CREATE POLICY "Admins can view audit log" ON role_change_audit
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role IN ('admin', 'owner', 'superadmin')
    )
  );

-- 8. CREATE FUNCTION TO LOG ROLE CHANGES
-- =====================================================
CREATE OR REPLACE FUNCTION public.log_role_change()
RETURNS TRIGGER AS $$
BEGIN
  -- Only log if role actually changed
  IF OLD.role IS DISTINCT FROM NEW.role THEN
    INSERT INTO role_change_audit (user_id, changed_by, old_role, new_role)
    VALUES (NEW.id, auth.uid(), OLD.role, NEW.role);
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 9. CREATE TRIGGER FOR ROLE CHANGE LOGGING
-- =====================================================
DROP TRIGGER IF EXISTS on_role_changed ON profiles;
CREATE TRIGGER on_role_changed
  AFTER UPDATE ON profiles
  FOR EACH ROW
  WHEN (OLD.role IS DISTINCT FROM NEW.role)
  EXECUTE FUNCTION public.log_role_change();

-- 10. CREATE HELPER FUNCTIONS FOR ROLE CHECKS
-- =====================================================

-- Function to check if user is admin
CREATE OR REPLACE FUNCTION public.is_admin(user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM profiles
    WHERE id = user_id
    AND role IN ('admin', 'owner', 'superadmin')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Function to check if user has required role level
CREATE OR REPLACE FUNCTION public.has_role_level(
  user_id UUID,
  required_role user_role
)
RETURNS BOOLEAN AS $$
DECLARE
  user_role_level INT;
  required_role_level INT;
BEGIN
  -- Get role levels (higher = more permissions)
  SELECT CASE
    WHEN role = 'user' THEN 1
    WHEN role = 'premium' THEN 2
    WHEN role = 'admin' THEN 3
    WHEN role = 'owner' THEN 4
    WHEN role = 'superadmin' THEN 5
    ELSE 0
  END INTO user_role_level
  FROM profiles
  WHERE id = user_id;
  
  required_role_level := CASE
    WHEN required_role = 'user' THEN 1
    WHEN required_role = 'premium' THEN 2
    WHEN required_role = 'admin' THEN 3
    WHEN required_role = 'owner' THEN 4
    WHEN required_role = 'superadmin' THEN 5
    ELSE 0
  END;
  
  RETURN user_role_level >= required_role_level;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- 11. GRANT NECESSARY PERMISSIONS
-- =====================================================
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT ON profiles TO authenticated;
GRANT SELECT ON role_change_audit TO authenticated;

-- 12. ADD INDEXES FOR PERFORMANCE
-- =====================================================
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_role_change_audit_user ON role_change_audit(user_id);
CREATE INDEX IF NOT EXISTS idx_role_change_audit_changed_by ON role_change_audit(changed_by);

-- =====================================================
-- VALIDATION COMPLETE
-- =====================================================
-- ✅ Role enum type created
-- ✅ Profiles table validated with proper role column
-- ✅ Default role assignment on user creation
-- ✅ RLS policies for role-based access
-- ✅ Role change audit logging
-- ✅ Helper functions for role checks
-- ✅ Performance indexes added