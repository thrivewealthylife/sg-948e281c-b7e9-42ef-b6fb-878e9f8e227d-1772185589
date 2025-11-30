-- DIAGNOSTIC QUERIES
-- Run these first to understand the current state

-- 1. Check if your user exists in auth.users
SELECT id, email, created_at, deleted_at
FROM auth.users
WHERE id = '960743e0-f490-41cd-8b72-7f4f5543be40';

-- 2. Check if your profile already exists
SELECT id, email, full_name, role, plan, created_at
FROM profiles
WHERE id = '960743e0-f490-41cd-8b72-7f4f5543be40';

-- 3. Check all foreign key constraints on profiles table
SELECT
    conname AS constraint_name,
    conrelid::regclass AS table_name,
    confrelid::regclass AS referenced_table,
    a.attname AS column_name,
    af.attname AS referenced_column
FROM pg_constraint AS c
JOIN pg_attribute AS a ON a.attnum = ANY(c.conkey) AND a.attrelid = c.conrelid
JOIN pg_attribute AS af ON af.attnum = ANY(c.confkey) AND af.attrelid = c.confrelid
WHERE c.conrelid = 'profiles'::regclass
AND c.contype = 'f';

-- SOLUTION 1: If profile already exists (most likely case)
-- The error happens because you're trying to INSERT when you should UPDATE
-- This is already fixed in the code, but if you need to manually update:

UPDATE profiles
SET 
    email = 'maf@thrivewealthylife.com',
    full_name = 'Your Name',
    updated_at = NOW()
WHERE id = '960743e0-f490-41cd-8b72-7f4f5543be40';

-- SOLUTION 2: If you need to create a fresh profile
-- First delete the old one (if it exists)
DELETE FROM profiles WHERE id = '960743e0-f490-41cd-8b72-7f4f5543be40';

-- Then insert a new one (make sure the user exists in auth.users first!)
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
    'Your Name',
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

-- SOLUTION 3: If the foreign key constraint is wrong
-- Check what the constraint is referencing
SELECT 
    tc.constraint_name,
    tc.table_name,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
WHERE tc.table_name = 'profiles' AND tc.constraint_type = 'FOREIGN KEY';

-- If the constraint is incorrectly pointing to a non-existent 'users' table
-- instead of 'auth.users', you may need to drop and recreate it:

-- Drop the incorrect foreign key constraint
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_id_fkey;

-- Add the correct foreign key constraint pointing to auth.users
ALTER TABLE profiles 
ADD CONSTRAINT profiles_id_fkey 
FOREIGN KEY (id) 
REFERENCES auth.users(id) 
ON DELETE CASCADE;

-- VERIFICATION: After fixing, verify everything works
SELECT 
    p.id,
    p.email,
    p.full_name,
    p.role,
    p.plan,
    au.email AS auth_email,
    au.created_at AS auth_created
FROM profiles p
JOIN auth.users au ON p.id = au.id
WHERE p.id = '960743e0-f490-41cd-8b72-7f4f5543be40';
