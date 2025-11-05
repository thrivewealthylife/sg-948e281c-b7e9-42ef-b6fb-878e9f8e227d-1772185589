-- Add unique constraint on profiles.email to prevent duplicates at database level
-- This ensures no duplicate emails can be inserted, even if application-level checks fail

-- 1. Create unique index on email (case-insensitive)
DO $$
BEGIN
    -- Drop existing index if it exists
    DROP INDEX IF EXISTS profiles_email_unique_idx;
    
    -- Create new unique index (case-insensitive)
    CREATE UNIQUE INDEX profiles_email_unique_idx ON profiles(LOWER(email));
    
    RAISE NOTICE 'Created unique index on profiles.email';
END $$;

-- 2. Add NOT NULL constraint on email
ALTER TABLE profiles 
DROP CONSTRAINT IF EXISTS profiles_email_not_null;

ALTER TABLE profiles 
ADD CONSTRAINT profiles_email_not_null 
CHECK (email IS NOT NULL AND email != '');

-- 3. Update RLS policies to prevent duplicate email inserts
DROP POLICY IF EXISTS "Users can insert their own profile" ON profiles;

CREATE POLICY "Users can insert their own profile" 
ON profiles FOR INSERT 
WITH CHECK (
  auth.uid() = id 
  AND NOT EXISTS (
    SELECT 1 FROM profiles WHERE LOWER(email) = LOWER((SELECT email FROM auth.users WHERE id = auth.uid()))
  )
);

-- Add comments for documentation
COMMENT ON INDEX profiles_email_unique_idx IS 'Ensures email uniqueness (case-insensitive) - prevents duplicate registrations';
COMMENT ON CONSTRAINT profiles_email_not_null ON profiles IS 'Ensures email is never null or empty';