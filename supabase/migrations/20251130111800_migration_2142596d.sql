-- Create function to handle new user profile creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  -- Insert profile for new user
  INSERT INTO public.profiles (id, email, full_name, role, plan, subscription_type, subscription_status, created_at, updated_at)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    'user',
    'free',
    'free',
    'active',
    NOW(),
    NOW()
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = COALESCE(EXCLUDED.full_name, profiles.full_name),
    updated_at = NOW();
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger on auth.users table
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT OR UPDATE ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Create function to auto-upgrade admin users to lifetime plan
CREATE OR REPLACE FUNCTION public.ensure_admin_has_lifetime_plan()
RETURNS TRIGGER AS $$
DECLARE
  admin_emails TEXT[] := ARRAY['maf@thrivewealthylife.com', 'maf@app.thrivewealthylife.com'];
BEGIN
  -- Check if user is an admin by email
  IF NEW.email = ANY(admin_emails) THEN
    -- Automatically set admin role and lifetime plan
    NEW.role := 'owner';
    NEW.plan := 'lifetime';
    NEW.subscription_type := 'lifetime';
    NEW.subscription_status := 'active';
  -- Check if user has admin role but not lifetime plan
  ELSIF NEW.role IN ('admin', 'owner', 'superadmin') AND NEW.plan != 'lifetime' THEN
    -- Auto-upgrade admins to lifetime plan
    NEW.plan := 'lifetime';
    NEW.subscription_type := 'lifetime';
    NEW.subscription_status := 'active';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger on profiles table to auto-upgrade admins
DROP TRIGGER IF EXISTS ensure_admin_lifetime_plan ON public.profiles;
CREATE TRIGGER ensure_admin_lifetime_plan
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.ensure_admin_has_lifetime_plan();

-- Manually repair existing admin profiles (one-time fix)
UPDATE public.profiles
SET 
  role = 'owner',
  plan = 'lifetime',
  subscription_type = 'lifetime',
  subscription_status = 'active',
  updated_at = NOW()
WHERE 
  email IN ('maf@thrivewealthylife.com', 'maf@app.thrivewealthylife.com')
  AND (role != 'owner' OR plan != 'lifetime');