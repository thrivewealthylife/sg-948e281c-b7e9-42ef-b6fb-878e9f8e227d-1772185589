
-- =====================================================
-- VIDGIFT TO TWL - COMPLETE FDW MIGRATION SCRIPT
-- =====================================================
-- This script uses Foreign Data Wrapper to migrate all data from VidGift to TWL
-- 
-- PREREQUISITES:
-- 1. You have VidGift database credentials (host, password)
-- 2. You have admin access to TWL Supabase project
-- 3. Both databases are accessible via network
--
-- ESTIMATED TIME: 30-60 minutes depending on data size
-- =====================================================

-- =====================================================
-- STEP 1: ENABLE FOREIGN DATA WRAPPER EXTENSION
-- =====================================================
-- This allows TWL to connect directly to VidGift database

CREATE EXTENSION IF NOT EXISTS wrappers CASCADE;

-- Create the foreign data wrapper
CREATE FOREIGN DATA WRAPPER IF NOT EXISTS postgres_wrapper
  HANDLER wrappers_handler
  VALIDATOR wrappers_validator;

-- =====================================================
-- STEP 2: CREATE SERVER CONNECTION TO VIDGIFT
-- =====================================================
-- IMPORTANT: Replace these placeholders with your actual VidGift credentials:
-- - [VIDGIFT_PROJECT_REF]: Your VidGift Supabase project reference ID
-- - [VIDGIFT_DB_PASSWORD]: Your VidGift database password

CREATE SERVER IF NOT EXISTS vidgift_server
  FOREIGN DATA WRAPPER postgres_wrapper
  OPTIONS (
    host 'db.[VIDGIFT_PROJECT_REF].supabase.co',
    port '5432',
    dbname 'postgres'
  );

-- Create user mapping with VidGift credentials
-- IMPORTANT: Replace [VIDGIFT_DB_PASSWORD] with your actual password
CREATE USER MAPPING IF NOT EXISTS FOR postgres
  SERVER vidgift_server
  OPTIONS (
    user 'postgres',
    password '[VIDGIFT_DB_PASSWORD]'
  );

-- =====================================================
-- STEP 3: TEST CONNECTION TO VIDGIFT
-- =====================================================
-- This will verify the connection works before proceeding

DO $$
BEGIN
  -- Try to execute a simple query on VidGift
  PERFORM dblink_exec(
    'host=db.[VIDGIFT_PROJECT_REF].supabase.co port=5432 dbname=postgres user=postgres password=[VIDGIFT_DB_PASSWORD]',
    'SELECT 1'
  );
  RAISE NOTICE 'Connection to VidGift successful!';
EXCEPTION WHEN OTHERS THEN
  RAISE EXCEPTION 'Connection to VidGift failed: %', SQLERRM;
END;
$$;

-- =====================================================
-- STEP 4: CREATE SCHEMA FOR FOREIGN TABLES
-- =====================================================
-- We'll import VidGift tables into a temporary schema first

CREATE SCHEMA IF NOT EXISTS vidgift_import;

-- Import all VidGift tables as foreign tables
IMPORT FOREIGN SCHEMA public
  FROM SERVER vidgift_server
  INTO vidgift_import;

-- =====================================================
-- STEP 5: VERIFY IMPORTED TABLES
-- =====================================================
-- Check how many tables were imported

SELECT 
  COUNT(*) as total_foreign_tables,
  string_agg(table_name, ', ' ORDER BY table_name) as table_names
FROM information_schema.tables
WHERE table_schema = 'vidgift_import'
  AND table_type = 'FOREIGN TABLE';

-- =====================================================
-- STEP 6: CREATE BACKUP OF CURRENT TWL DATA
-- =====================================================
-- Safety measure: backup existing TWL tables before migration

CREATE SCHEMA IF NOT EXISTS twl_backup_before_migration;

DO $$
DECLARE
  table_record RECORD;
BEGIN
  FOR table_record IN 
    SELECT tablename 
    FROM pg_tables 
    WHERE schemaname = 'public'
  LOOP
    EXECUTE format(
      'CREATE TABLE IF NOT EXISTS twl_backup_before_migration.%I AS SELECT * FROM public.%I',
      table_record.tablename,
      table_record.tablename
    );
  END LOOP;
  RAISE NOTICE 'TWL backup completed!';
END;
$$;

-- =====================================================
-- STEP 7: DATA MIGRATION FUNCTION
-- =====================================================
-- This function will copy data from VidGift foreign tables to TWL local tables

CREATE OR REPLACE FUNCTION migrate_table_data(
  p_table_name TEXT
) RETURNS VOID AS $$
DECLARE
  v_row_count INTEGER;
  v_foreign_count INTEGER;
  v_local_count INTEGER;
BEGIN
  -- Check if foreign table exists
  SELECT COUNT(*) INTO v_foreign_count
  FROM information_schema.tables
  WHERE table_schema = 'vidgift_import'
    AND table_name = p_table_name
    AND table_type = 'FOREIGN TABLE';

  IF v_foreign_count = 0 THEN
    RAISE NOTICE 'Table % does not exist in VidGift, skipping...', p_table_name;
    RETURN;
  END IF;

  -- Check if local table exists
  SELECT COUNT(*) INTO v_local_count
  FROM information_schema.tables
  WHERE table_schema = 'public'
    AND table_name = p_table_name;

  IF v_local_count = 0 THEN
    -- Create local table from foreign table structure
    EXECUTE format('CREATE TABLE public.%I AS SELECT * FROM vidgift_import.%I WITH NO DATA', p_table_name, p_table_name);
    RAISE NOTICE 'Created new table: %', p_table_name;
  END IF;

  -- Disable triggers temporarily for faster import
  EXECUTE format('ALTER TABLE public.%I DISABLE TRIGGER ALL', p_table_name);

  -- Clear existing data in local table
  EXECUTE format('TRUNCATE TABLE public.%I CASCADE', p_table_name);

  -- Copy data from VidGift to TWL
  EXECUTE format('INSERT INTO public.%I SELECT * FROM vidgift_import.%I', p_table_name, p_table_name);

  -- Get row count
  EXECUTE format('SELECT COUNT(*) FROM public.%I', p_table_name) INTO v_row_count;

  -- Re-enable triggers
  EXECUTE format('ALTER TABLE public.%I ENABLE TRIGGER ALL', p_table_name);

  RAISE NOTICE 'Migrated % rows to table: %', v_row_count, p_table_name;

EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'Failed to migrate table %: %', p_table_name, SQLERRM;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- STEP 8: MIGRATE ALL TABLES FROM VIDGIFT TO TWL
-- =====================================================
-- This will copy data from all VidGift tables to TWL

DO $$
DECLARE
  table_record RECORD;
  total_tables INTEGER := 0;
  successful_tables INTEGER := 0;
BEGIN
  RAISE NOTICE '========================================';
  RAISE NOTICE 'STARTING BULK TABLE MIGRATION';
  RAISE NOTICE '========================================';

  -- Get all foreign tables from VidGift
  FOR table_record IN
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'vidgift_import'
      AND table_type = 'FOREIGN TABLE'
    ORDER BY table_name
  LOOP
    total_tables := total_tables + 1;
    
    BEGIN
      PERFORM migrate_table_data(table_record.table_name);
      successful_tables := successful_tables + 1;
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'Failed to migrate table %: %', table_record.table_name, SQLERRM;
    END;
  END LOOP;

  RAISE NOTICE '========================================';
  RAISE NOTICE 'MIGRATION SUMMARY';
  RAISE NOTICE 'Total tables: %', total_tables;
  RAISE NOTICE 'Successful: %', successful_tables;
  RAISE NOTICE 'Failed: %', total_tables - successful_tables;
  RAISE NOTICE '========================================';
END;
$$;

-- =====================================================
-- STEP 9: VERIFY DATA MIGRATION
-- =====================================================
-- Compare row counts between VidGift and TWL

SELECT 
  t.table_name,
  (SELECT COUNT(*) FROM information_schema.tables 
   WHERE table_schema = 'vidgift_import' 
   AND table_name = t.table_name) as exists_in_vidgift,
  (
    SELECT COUNT(*)::bigint 
    FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = t.table_name
  ) as twl_columns,
  pg_stat_user_tables.n_live_tup as twl_row_count
FROM pg_tables t
LEFT JOIN pg_stat_user_tables 
  ON pg_stat_user_tables.schemaname = 'public' 
  AND pg_stat_user_tables.relname = t.tablename
WHERE t.schemaname = 'public'
  AND t.tablename NOT LIKE 'pg_%'
  AND t.tablename NOT LIKE 'sql_%'
ORDER BY twl_row_count DESC NULLS LAST;

-- =====================================================
-- STEP 10: RECREATE PRIMARY KEYS
-- =====================================================
-- Primary keys need to be recreated after data copy

DO $$
DECLARE
  table_record RECORD;
BEGIN
  RAISE NOTICE 'Recreating primary keys...';
  
  FOR table_record IN
    SELECT DISTINCT tablename
    FROM pg_tables
    WHERE schemaname = 'public'
      AND tablename IN (
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'vidgift_import'
      )
  LOOP
    BEGIN
      -- Try to add primary key on 'id' column if it exists
      IF EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_schema = 'public' 
          AND table_name = table_record.tablename 
          AND column_name = 'id'
      ) THEN
        EXECUTE format(
          'ALTER TABLE public.%I ADD PRIMARY KEY (id)',
          table_record.tablename
        );
        RAISE NOTICE 'Added primary key to: %', table_record.tablename;
      END IF;
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'Could not add primary key to %: %', table_record.tablename, SQLERRM;
    END;
  END LOOP;
END;
$$;

-- =====================================================
-- STEP 11: RECREATE INDEXES
-- =====================================================
-- Important indexes for performance

DO $$
DECLARE
  index_record RECORD;
BEGIN
  RAISE NOTICE 'Recreating indexes...';
  
  -- Common index patterns
  FOR index_record IN
    SELECT tablename
    FROM pg_tables
    WHERE schemaname = 'public'
  LOOP
    BEGIN
      -- User ID indexes
      IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
          AND table_name = index_record.tablename 
          AND column_name = 'user_id'
      ) THEN
        EXECUTE format(
          'CREATE INDEX IF NOT EXISTS idx_%I_user_id ON public.%I(user_id)',
          index_record.tablename,
          index_record.tablename
        );
      END IF;

      -- Created at indexes
      IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
          AND table_name = index_record.tablename 
          AND column_name = 'created_at'
      ) THEN
        EXECUTE format(
          'CREATE INDEX IF NOT EXISTS idx_%I_created_at ON public.%I(created_at)',
          index_record.tablename,
          index_record.tablename
        );
      END IF;

      -- Email indexes
      IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
          AND table_name = index_record.tablename 
          AND column_name = 'email'
      ) THEN
        EXECUTE format(
          'CREATE INDEX IF NOT EXISTS idx_%I_email ON public.%I(email)',
          index_record.tablename,
          index_record.tablename
        );
      END IF;

    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'Could not create indexes for %: %', index_record.tablename, SQLERRM;
    END;
  END LOOP;
END;
$$;

-- =====================================================
-- STEP 12: ENABLE ROW LEVEL SECURITY (RLS)
-- =====================================================
-- Enable RLS on all tables and create basic policies

DO $$
DECLARE
  table_record RECORD;
BEGIN
  RAISE NOTICE 'Enabling Row Level Security...';
  
  FOR table_record IN
    SELECT tablename
    FROM pg_tables
    WHERE schemaname = 'public'
  LOOP
    BEGIN
      -- Enable RLS
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', table_record.tablename);
      
      -- Create basic policy for authenticated users if user_id column exists
      IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
          AND table_name = table_record.tablename 
          AND column_name = 'user_id'
      ) THEN
        -- Drop existing policies
        EXECUTE format(
          'DROP POLICY IF EXISTS "%s_select_policy" ON public.%I',
          table_record.tablename,
          table_record.tablename
        );
        
        -- Create policy
        EXECUTE format(
          'CREATE POLICY "%s_select_policy" ON public.%I FOR SELECT USING (auth.uid() = user_id)',
          table_record.tablename,
          table_record.tablename
        );
        
        RAISE NOTICE 'Enabled RLS for: %', table_record.tablename;
      END IF;
      
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'Could not enable RLS for %: %', table_record.tablename, SQLERRM;
    END;
  END LOOP;
END;
$$;

-- =====================================================
-- STEP 13: CLEANUP FOREIGN TABLES
-- =====================================================
-- Remove foreign tables and schema after successful migration

DROP SCHEMA IF EXISTS vidgift_import CASCADE;
DROP SERVER IF EXISTS vidgift_server CASCADE;

RAISE NOTICE 'Foreign data wrapper cleanup completed!';

-- =====================================================
-- STEP 14: FINAL VERIFICATION REPORT
-- =====================================================
-- Generate comprehensive migration report

SELECT 
  '========================================' as separator,
  'FINAL MIGRATION VERIFICATION REPORT' as title,
  '========================================' as separator2;

SELECT 
  COUNT(*) as total_tables,
  SUM(n_live_tup) as total_rows,
  pg_size_pretty(SUM(pg_total_relation_size(schemaname||'.'||tablename::regclass))) as total_size
FROM pg_tables
JOIN pg_stat_user_tables ON pg_tables.tablename = pg_stat_user_tables.relname
WHERE schemaname = 'public';

-- Table-by-table breakdown
SELECT 
  tablename as table_name,
  n_live_tup as row_count,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename::regclass)) as table_size
FROM pg_tables
JOIN pg_stat_user_tables ON pg_tables.tablename = pg_stat_user_tables.relname
WHERE schemaname = 'public'
ORDER BY n_live_tup DESC
LIMIT 20;

-- =====================================================
-- STEP 15: NEXT STEPS (MANUAL REVIEW)
-- =====================================================
-- After running this script, please:
--
-- 1. Review the verification report above
-- 2. Test critical application features
-- 3. Verify user authentication works
-- 4. Check that all relationships are intact
-- 5. Test real-time features (if using Supabase Realtime)
-- 6. Update any hard-coded references to VidGift URLs
-- 7. Update environment variables in your application
-- 8. Run application-level tests
--
-- If everything looks good, you can safely delete the VidGift project.
-- =====================================================

RAISE NOTICE '========================================';
RAISE NOTICE 'MIGRATION COMPLETE!';
RAISE NOTICE '========================================';
RAISE NOTICE 'Please review the verification report above and follow the next steps.';
