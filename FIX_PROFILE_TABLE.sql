-- ============================================
-- DIAGNOSTIC: Check the actual foreign key constraint
-- ============================================

-- 1. Find the exact foreign key constraint details
SELECT 
    tc.constraint_name,
    tc.table_schema,
    tc.table_name,
    kcu.column_name,
    ccu.table_schema AS foreign_table_schema,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name,
    rc.delete_rule,
    rc.update_rule
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
    AND ccu.table_schema = tc.table_schema
JOIN information_schema.referential_constraints AS rc
    ON rc.constraint_name = tc.constraint_name
    AND rc.constraint_schema = tc.table_schema
WHERE tc.table_name = 'profiles' 
    AND tc.constraint_type = 'FOREIGN KEY'
    AND tc.constraint_name = 'profiles_id_fkey';

-- 2. Check if there's a "users" table in public schema (the problem!)
SELECT table_schema, table_name 
FROM information_schema.tables 
WHERE table_name = 'users';

-- 3. Verify your user exists in auth.users (should return 1 row)
SELECT id, email, created_at 
FROM auth.users 
WHERE id = '960743e0-f490-41cd-8b72-7f4f5543be40';

-- 4. Check if profile already exists
SELECT id, email, created_at 
FROM profiles 
WHERE id = '960743e0-f490-41cd-8b72-7f4f5543be40';

-- ============================================
-- FIX: Drop and recreate the foreign key constraint
-- ============================================

-- Step 1: Drop the incorrect foreign key constraint
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_id_fkey;

-- Step 2: Add the CORRECT foreign key constraint pointing to auth.users
ALTER TABLE profiles 
ADD CONSTRAINT profiles_id_fkey 
FOREIGN KEY (id) 
REFERENCES auth.users(id) 
ON DELETE CASCADE;

-- ============================================
-- ALTERNATIVE FIX: If profile already exists, just update it
-- ============================================

-- If the profile row already exists, update it instead of trying to insert
UPDATE profiles
SET 
    email = 'maf@thrivewealthylife.com',
    updated_at = NOW()
WHERE id = '960743e0-f490-41cd-8b72-7f4f5543be40';

-- ============================================
-- VERIFICATION: Confirm everything is fixed
-- ============================================

-- This should now work without foreign key errors
INSERT INTO profiles (
    id,
    email,
    full_name,
    plan,
    role,
    subscription_type,
    subscription_status,
    metadata
)
VALUES (
    '960743e0-f490-41cd-8b72-7f4f5543be40',
    'maf@thrivewealthylife.com',
    'Mohamed Ali Ferjani',
    'free',
    'user',
    'free',
    'active',
    '{}'::jsonb
)
ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = EXCLUDED.full_name,
    updated_at = NOW();

-- Final verification: Join profiles with auth.users
SELECT 
    p.id,
    p.email AS profile_email,
    p.full_name,
    p.role,
    p.plan,
    au.email AS auth_email,
    au.created_at AS auth_created_at,
    p.created_at AS profile_created_at
FROM profiles p
JOIN auth.users au ON p.id = au.id
WHERE p.id = '960743e0-f490-41cd-8b72-7f4f5543be40';
