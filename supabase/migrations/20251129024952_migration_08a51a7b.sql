-- COMPREHENSIVE PROFILE TABLE REFRESH FOR TWL AI PROJECT
-- This will ensure the profiles table is properly connected and working

-- Step 1: Drop existing trigger if it exists (we'll recreate it fresh)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;

-- Step 2: Create the profile auto-creation function
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (
    id,
    email,
    full_name,
    avatar_url,
    plan,
    role,
    subscription_type,
    subscription_status,
    metadata,
    tts_preferences,
    onboarding_completed,
    is_super_admin,
    created_at,
    updated_at
  )
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.raw_user_meta_data->>'avatar_url',
    'free',
    'user',
    'free',
    'active',
    '{}'::jsonb,
    '{"speed": 1.0, "volume": 1.0, "provider": "browser", "voiceGender": "female"}'::jsonb,
    false,
    false,
    NOW(),
    NOW()
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 3: Create the trigger that fires on new user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Step 4: Refresh RLS policies (drop all and recreate fresh)
DROP POLICY IF EXISTS "Service role can insert profiles" ON profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON profiles;
DROP POLICY IF EXISTS "Users can view their own profile" ON profiles;
DROP POLICY IF EXISTS "Public profiles viewable" ON profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Superadmins can update roles" ON profiles;

-- Enable RLS (should already be enabled, but ensuring it)
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Create fresh RLS policies
CREATE POLICY "Service role can insert profiles"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Users can view their own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (
    auth.uid() = id 
    AND role = (
      SELECT role 
      FROM profiles 
      WHERE id = auth.uid()
    )
  );

CREATE POLICY "Public profiles viewable"
  ON profiles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can view all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 
      FROM profiles 
      WHERE id = auth.uid() 
      AND role IN ('admin', 'owner', 'superadmin')
    )
  );

CREATE POLICY "Superadmins can update roles"
  ON profiles FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 
      FROM profiles 
      WHERE id = auth.uid() 
      AND role = 'superadmin'
    )
  );

-- Step 5: Update your master admin profile to ensure is_super_admin is set
UPDATE profiles
SET 
  is_super_admin = true,
  role = 'admin',
  onboarding_completed = true,
  updated_at = NOW()
WHERE email = 'maf@thrivewealthylife.com';

-- Step 6: Verify the profile exists and is correct
SELECT 
  id,
  email,
  full_name,
  role,
  is_super_admin,
  plan,
  subscription_type,
  subscription_status,
  onboarding_completed,
  created_at,
  updated_at
FROM profiles
WHERE email = 'maf@thrivewealthylife.com';