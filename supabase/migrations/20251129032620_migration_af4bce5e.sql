-- ============================================================================
-- CRITICAL: CREATE PROFILES TABLE (The Foundation of User Management)
-- ============================================================================

-- Drop the table if it exists (to ensure clean state)
DROP TABLE IF EXISTS profiles CASCADE;

-- Create the profiles table with ALL required fields
CREATE TABLE profiles (
  -- Identity
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE,
  full_name TEXT,
  avatar_url TEXT,
  
  -- Roles and Plans
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin', 'owner', 'superadmin')),
  plan TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'premium', 'lifetime', 'vip')),
  subscription_type TEXT DEFAULT 'free' CHECK (subscription_type IN ('free', 'monthly', 'annual', 'lifetime')),
  subscription_status TEXT DEFAULT 'active' CHECK (subscription_status IN ('active', 'canceled', 'past_due', 'trialing')),
  
  -- Contact Information
  phone TEXT,
  birthday DATE,
  
  -- CRM Integration
  crm_lead_id TEXT,
  
  -- Email Management
  email_bounced BOOLEAN DEFAULT FALSE,
  email_bounce_reason TEXT,
  email_unsubscribed BOOLEAN DEFAULT FALSE,
  email_unsubscribed_at TIMESTAMP WITH TIME ZONE,
  last_email_engagement TIMESTAMP WITH TIME ZONE,
  
  -- Preferences and Metadata
  metadata JSONB DEFAULT '{}'::JSONB,
  tts_preferences JSONB DEFAULT '{}'::JSONB,
  
  -- Onboarding
  onboarding_completed BOOLEAN DEFAULT FALSE,
  
  -- Super Admin Flag
  is_super_admin BOOLEAN DEFAULT FALSE,
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================================
-- INDEXES FOR PERFORMANCE
-- ============================================================================

CREATE INDEX idx_profiles_email ON profiles(email);
CREATE INDEX idx_profiles_role ON profiles(role);
CREATE INDEX idx_profiles_plan ON profiles(plan);
CREATE INDEX idx_profiles_crm_lead_id ON profiles(crm_lead_id);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) - REQUIRED
-- ============================================================================

-- Enable RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view their own profile
CREATE POLICY "Users can view their own profile" 
  ON profiles 
  FOR SELECT 
  USING (auth.uid() = id);

-- Policy: Users can update their own profile
CREATE POLICY "Users can update their own profile" 
  ON profiles 
  FOR UPDATE 
  USING (auth.uid() = id);

-- Policy: Admins can view all profiles
CREATE POLICY "Admins can view all profiles" 
  ON profiles 
  FOR SELECT 
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() 
      AND role IN ('admin', 'owner', 'superadmin')
    )
  );

-- Policy: Admins can update all profiles
CREATE POLICY "Admins can update all profiles" 
  ON profiles 
  FOR UPDATE 
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() 
      AND role IN ('admin', 'owner', 'superadmin')
    )
  );

-- ============================================================================
-- TRIGGER: Auto-create profile when user signs up
-- ============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role, plan)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    'user',
    'free'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop trigger if exists
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Create trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- TRIGGER: Auto-update updated_at timestamp
-- ============================================================================

CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop trigger if exists
DROP TRIGGER IF EXISTS on_profile_updated ON profiles;

-- Create trigger
CREATE TRIGGER on_profile_updated
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- SET MASTER ADMIN (maf@thrivewealthylife.com)
-- ============================================================================

-- Note: This will only work if the user already exists in auth.users
-- If not, the profile will be created automatically when they sign up
DO $$
DECLARE
  master_user_id UUID;
BEGIN
  -- Try to find the master admin in auth.users
  SELECT id INTO master_user_id 
  FROM auth.users 
  WHERE email = 'maf@thrivewealthylife.com';
  
  IF master_user_id IS NOT NULL THEN
    -- Create or update the master admin profile
    INSERT INTO profiles (id, email, full_name, role, plan, is_super_admin)
    VALUES (
      master_user_id,
      'maf@thrivewealthylife.com',
      'Master Admin',
      'admin',
      'vip',
      TRUE
    )
    ON CONFLICT (id) DO UPDATE SET
      role = 'admin',
      plan = 'vip',
      is_super_admin = TRUE,
      updated_at = NOW();
    
    RAISE NOTICE 'Master admin profile created/updated successfully';
  ELSE
    RAISE NOTICE 'Master admin user not found in auth.users - profile will be auto-created on first login';
  END IF;
END $$;