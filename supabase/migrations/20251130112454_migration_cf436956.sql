-- Drop existing trigger and function
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user();

-- Create a simpler, bulletproof function for profile sync
CREATE OR REPLACE FUNCTION public.sync_user_profile()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  user_email TEXT;
  user_role TEXT;
  user_plan TEXT;
BEGIN
  -- Get email from NEW record
  user_email := NEW.email;
  
  -- Check if this is an admin email (hardcoded owner)
  IF user_email = 'brandon@thrivenowwealth.com' THEN
    user_role := 'owner';
    user_plan := 'lifetime';
  ELSE
    user_role := 'user';
    user_plan := 'free';
  END IF;

  -- Upsert profile based on UUID (but driven by email)
  INSERT INTO public.profiles (
    id,
    email,
    role,
    plan,
    created_at,
    updated_at
  ) VALUES (
    NEW.id,
    user_email,
    user_role,
    user_plan,
    NOW(),
    NOW()
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    role = CASE 
      WHEN EXCLUDED.email = 'brandon@thrivenowwealth.com' THEN 'owner'
      ELSE profiles.role
    END,
    plan = CASE 
      WHEN EXCLUDED.email = 'brandon@thrivenowwealth.com' THEN 'lifetime'
      ELSE profiles.plan
    END,
    updated_at = NOW();

  RETURN NEW;
END;
$$;

-- Create trigger on auth.users
CREATE TRIGGER on_auth_user_created
  AFTER INSERT OR UPDATE ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_user_profile();

-- Manually sync existing admin user right now
DO $$
DECLARE
  admin_user_id UUID;
BEGIN
  -- Find admin user ID by email
  SELECT id INTO admin_user_id
  FROM auth.users
  WHERE email = 'brandon@thrivenowwealth.com'
  LIMIT 1;

  -- If admin user exists, ensure profile is correct
  IF admin_user_id IS NOT NULL THEN
    INSERT INTO public.profiles (
      id,
      email,
      role,
      plan,
      created_at,
      updated_at
    ) VALUES (
      admin_user_id,
      'brandon@thrivenowwealth.com',
      'owner',
      'lifetime',
      NOW(),
      NOW()
    )
    ON CONFLICT (id) DO UPDATE SET
      email = 'brandon@thrivenowwealth.com',
      role = 'owner',
      plan = 'lifetime',
      updated_at = NOW();
  END IF;
END $$;