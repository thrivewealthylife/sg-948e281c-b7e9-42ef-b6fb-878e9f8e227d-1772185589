-- ============================================================================
-- VIDGIFT TO TWL - COMPLETE 80-TABLE MIGRATION SCRIPT
-- ============================================================================
-- This script helps you migrate ALL 80 tables from VidGift to TWL efficiently
-- ============================================================================

-- ============================================================================
-- STEP 1: DISCOVERY - List all tables in VidGift database
-- ============================================================================
-- Run this in your VIDGIFT Supabase SQL Editor to see all tables
SELECT 
    schemaname,
    tablename,
    tableowner
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;

-- Count total tables
SELECT COUNT(*) as total_tables
FROM pg_tables
WHERE schemaname = 'public';

-- ============================================================================
-- STEP 2: GENERATE SCHEMA EXPORT
-- ============================================================================
-- Run this in VIDGIFT to get the complete schema definition for all tables
SELECT
    'CREATE TABLE ' || table_name || ' (' || E'\n' ||
    string_agg(
        '  ' || column_name || ' ' || data_type ||
        CASE
            WHEN character_maximum_length IS NOT NULL
            THEN '(' || character_maximum_length || ')'
            ELSE ''
        END ||
        CASE
            WHEN is_nullable = 'NO' THEN ' NOT NULL'
            ELSE ''
        END,
        ',' || E'\n'
    ) || E'\n' || ');'
FROM information_schema.columns
WHERE table_schema = 'public'
GROUP BY table_name
ORDER BY table_name;

-- ============================================================================
-- STEP 3: EXPORT ALL DATA (Run in VIDGIFT)
-- ============================================================================
-- This generates INSERT statements for all tables
-- WARNING: Large datasets may timeout - consider using pg_dump instead

-- Get row counts for all tables
SELECT 
    schemaname,
    tablename,
    n_live_tup as row_count
FROM pg_stat_user_tables
WHERE schemaname = 'public'
ORDER BY n_live_tup DESC;

-- ============================================================================
-- STEP 4: GENERATE FOREIGN KEY CONSTRAINTS (Run in VIDGIFT)
-- ============================================================================
SELECT
    'ALTER TABLE ' || tc.table_name ||
    ' ADD CONSTRAINT ' || tc.constraint_name ||
    ' FOREIGN KEY (' || kcu.column_name || ')' ||
    ' REFERENCES ' || ccu.table_name || '(' || ccu.column_name || ')' ||
    CASE
        WHEN rc.delete_rule = 'CASCADE' THEN ' ON DELETE CASCADE'
        WHEN rc.delete_rule = 'SET NULL' THEN ' ON DELETE SET NULL'
        ELSE ''
    END || ';'
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
    AND ccu.table_schema = tc.table_schema
LEFT JOIN information_schema.referential_constraints AS rc
    ON tc.constraint_name = rc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
    AND tc.table_schema = 'public'
ORDER BY tc.table_name;

-- ============================================================================
-- STEP 5: GENERATE RLS POLICIES (Run in VIDGIFT)
-- ============================================================================
SELECT
    'ALTER TABLE ' || tablename || ' ENABLE ROW LEVEL SECURITY;' || E'\n' ||
    string_agg(
        'CREATE POLICY "' || policyname || '" ON ' || tablename ||
        ' FOR ' || cmd ||
        CASE
            WHEN qual IS NOT NULL THEN ' USING (' || qual || ')'
            ELSE ''
        END ||
        CASE
            WHEN with_check IS NOT NULL THEN ' WITH CHECK (' || with_check || ')'
            ELSE ''
        END || ';',
        E'\n'
    )
FROM pg_policies
WHERE schemaname = 'public'
GROUP BY tablename
ORDER BY tablename;

-- ============================================================================
-- RECOMMENDED MIGRATION APPROACH
-- ============================================================================
/*
OPTION A: SUPABASE DASHBOARD METHOD (EASIEST)
1. Go to VidGift project → Database → Backups
2. Create a full backup
3. Download the backup file
4. Go to TWL project → Database → Backups
5. Upload and restore the backup

OPTION B: PG_DUMP METHOD (MOST RELIABLE)
Run these commands in your terminal:

# Export from VidGift (replace with your actual connection string)
pg_dump "postgresql://postgres:[PASSWORD]@[PROJECT_REF].supabase.co:5432/postgres" \
  --schema=public \
  --data-only \
  > vidgift_data.sql

# Import to TWL (replace with your actual connection string)
psql "postgresql://postgres:[PASSWORD]@[PROJECT_REF].supabase.co:5432/postgres" \
  < vidgift_data.sql

OPTION C: SUPABASE CLI METHOD (MOST PROFESSIONAL)
# Install Supabase CLI if not already installed
npm install -g supabase

# Link to VidGift project
supabase link --project-ref [VIDGIFT_PROJECT_REF]

# Export database
supabase db dump -f vidgift_backup.sql

# Link to TWL project
supabase link --project-ref [TWL_PROJECT_REF]

# Import database
supabase db push vidgift_backup.sql

OPTION D: TABLE-BY-TABLE COPY (MOST CONTROL)
For each table, run in VidGift SQL Editor:
COPY (SELECT * FROM table_name) TO STDOUT WITH CSV HEADER;

Then in TWL SQL Editor:
COPY table_name FROM STDIN WITH CSV HEADER;
[Paste the CSV data here]

*/

-- ============================================================================
-- STEP 6: VERIFICATION QUERIES (Run in TWL after migration)
-- ============================================================================

-- Verify table count matches
SELECT COUNT(*) as total_tables
FROM pg_tables
WHERE schemaname = 'public';

-- Verify row counts match original
SELECT 
    schemaname,
    tablename,
    n_live_tup as row_count
FROM pg_stat_user_tables
WHERE schemaname = 'public'
ORDER BY n_live_tup DESC;

-- Check for missing foreign keys
SELECT
    tc.table_name,
    tc.constraint_name,
    tc.constraint_type
FROM information_schema.table_constraints AS tc
WHERE tc.constraint_type = 'FOREIGN KEY'
    AND tc.table_schema = 'public'
ORDER BY tc.table_name;

-- Verify RLS is enabled on all tables
SELECT
    tablename,
    rowsecurity as rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;

-- ============================================================================
-- TROUBLESHOOTING
-- ============================================================================

-- If you get foreign key constraint errors during migration:
-- 1. Disable foreign key checks temporarily
SET session_replication_role = 'replica';
-- [Run your INSERT statements here]
SET session_replication_role = 'origin';

-- If you get duplicate key errors:
-- 1. Truncate tables in dependency order (children before parents)
TRUNCATE TABLE child_table CASCADE;
TRUNCATE TABLE parent_table CASCADE;

-- If you need to reset sequences after migration:
SELECT 
    'SELECT setval(''' || 
    pg_get_serial_sequence(table_schema || '.' || table_name, column_name) || 
    ''', (SELECT MAX(' || column_name || ') FROM ' || 
    table_schema || '.' || table_name || '));'
FROM information_schema.columns
WHERE table_schema = 'public'
    AND column_default LIKE 'nextval%'
ORDER BY table_name, column_name;

-- ============================================================================
-- POST-MIGRATION CHECKLIST
-- ============================================================================
/*
☐ All 80 tables migrated successfully
☐ Row counts match between VidGift and TWL
☐ Foreign key relationships preserved
☐ RLS policies applied correctly
☐ Sequences reset to correct values
☐ Indexes recreated
☐ Test critical user flows
☐ Verify authentication works
☐ Check file uploads/storage
☐ Test payment processing
☐ Verify email delivery
☐ Check API integrations
*/
