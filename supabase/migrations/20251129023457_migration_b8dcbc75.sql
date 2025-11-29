-- Add is_super_admin column to profiles table if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'profiles' 
    AND column_name = 'is_super_admin'
  ) THEN
    ALTER TABLE profiles ADD COLUMN is_super_admin BOOLEAN DEFAULT FALSE;
  END IF;
END $$;

-- Create index for role and super admin queries
CREATE INDEX IF NOT EXISTS idx_profiles_role_super_admin ON profiles(role, is_super_admin);

-- Set Maf Benzina as super admin
UPDATE profiles 
SET 
  role = 'admin',
  is_super_admin = TRUE,
  updated_at = NOW()
WHERE email = 'ma@thrivewealthylife.com';

-- Verify the update
SELECT 
  id,
  email,
  full_name,
  role,
  is_super_admin,
  created_at,
  updated_at
FROM profiles 
WHERE email = 'ma@thrivewealthylife.com';