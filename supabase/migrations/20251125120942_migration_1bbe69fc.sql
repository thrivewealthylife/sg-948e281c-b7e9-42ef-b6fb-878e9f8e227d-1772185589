-- Drop the old trigger function and create a new, simplified one
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  user_email TEXT;
  user_name TEXT;
BEGIN
  -- Extract email from NEW record
  user_email := NEW.email;
  
  -- Extract full name from metadata, fallback to email prefix
  user_name := COALESCE(
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'name',
    split_part(user_email, '@', 1)
  );
  
  -- Only insert if profile doesn't already exist for this user ID
  -- This prevents duplicate key violations
  INSERT INTO public.profiles (
    id,
    email,
    full_name,
    plan,
    role,
    created_at,
    updated_at
  )
  SELECT
    NEW.id,
    user_email,
    user_name,
    'free',
    'user',
    NOW(),
    NOW()
  WHERE NOT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = NEW.id
  );
  
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Log error but don't block user creation
  RAISE WARNING 'Error in handle_new_user trigger: %', SQLERRM;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recreate the trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();