# 🔧 Migration Helper Commands

Quick reference commands for common migration tasks.

## 📊 Pre-Migration Verification

### Check VidGift Table Count
```sql
-- Run this in VidGift SQL Editor
SELECT COUNT(*) as total_tables
FROM pg_tables
WHERE schemaname = 'public';
```

### Get VidGift Row Counts
```sql
-- Run this in VidGift SQL Editor
SELECT 
  tablename,
  n_live_tup as row_count
FROM pg_stat_user_tables
WHERE schemaname = 'public'
ORDER BY n_live_tup DESC;
```

### Get VidGift Database Size
```sql
-- Run this in VidGift SQL Editor
SELECT pg_size_pretty(pg_database_size('postgres')) as database_size;
```

---

## 🔍 During Migration Monitoring

### Check Foreign Tables Imported
```sql
-- Run this in TWL after STEP 4
SELECT COUNT(*) as foreign_tables
FROM information_schema.tables
WHERE table_schema = 'vidgift_import'
  AND table_type = 'FOREIGN TABLE';
```

### Monitor Migration Progress
```sql
-- Run this in TWL during STEP 8
SELECT 
  tablename,
  n_live_tup as rows_migrated
FROM pg_stat_user_tables
WHERE schemaname = 'public'
ORDER BY last_autovacuum DESC NULLS LAST;
```

---

## ✅ Post-Migration Verification

### Compare Table Counts: VidGift vs TWL
```sql
-- Run in TWL after migration
SELECT 
  'TWL' as database,
  COUNT(*) as total_tables,
  SUM(n_live_tup) as total_rows
FROM pg_stat_user_tables
WHERE schemaname = 'public';

-- Then compare with VidGift numbers from pre-migration check
```

### Check for Missing Primary Keys
```sql
-- Run in TWL after migration
SELECT 
  t.tablename
FROM pg_tables t
LEFT JOIN pg_constraint c 
  ON c.conrelid = (t.schemaname||'.'||t.tablename)::regclass 
  AND c.contype = 'p'
WHERE t.schemaname = 'public'
  AND c.conname IS NULL
ORDER BY t.tablename;
```

### Check for Missing Indexes
```sql
-- Run in TWL after migration
SELECT 
  tablename,
  COUNT(*) as index_count
FROM pg_indexes
WHERE schemaname = 'public'
GROUP BY tablename
ORDER BY index_count ASC;
```

### Verify RLS Enabled
```sql
-- Run in TWL after migration
SELECT 
  tablename,
  rowsecurity as rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;
```

---

## 🔧 Manual Table Migration (If Needed)

### Migrate Single Table
```sql
-- If a specific table failed, migrate it manually
CREATE TABLE public.your_table AS 
SELECT * FROM vidgift_import.your_table;

-- Add primary key
ALTER TABLE public.your_table ADD PRIMARY KEY (id);

-- Add indexes
CREATE INDEX idx_your_table_user_id ON public.your_table(user_id);
CREATE INDEX idx_your_table_created_at ON public.your_table(created_at);

-- Enable RLS
ALTER TABLE public.your_table ENABLE ROW LEVEL SECURITY;

-- Add policy
CREATE POLICY "your_table_select_policy" 
ON public.your_table 
FOR SELECT 
USING (auth.uid() = user_id);
```

### Migrate Table with Large Data (Batched)
```sql
-- For tables with millions of rows, migrate in batches
DO $$
DECLARE
  batch_size INTEGER := 10000;
  offset_val INTEGER := 0;
  row_count INTEGER;
BEGIN
  LOOP
    EXECUTE format(
      'INSERT INTO public.large_table 
       SELECT * FROM vidgift_import.large_table 
       ORDER BY id 
       LIMIT %s OFFSET %s',
      batch_size, offset_val
    );
    
    GET DIAGNOSTICS row_count = ROW_COUNT;
    EXIT WHEN row_count = 0;
    
    offset_val := offset_val + batch_size;
    RAISE NOTICE 'Migrated % rows...', offset_val;
    
    -- Small delay to avoid overwhelming database
    PERFORM pg_sleep(0.1);
  END LOOP;
END;
$$;
```

---

## 🗑️ Cleanup Commands

### Remove Foreign Data Wrapper (After Success)
```sql
-- Run in TWL after verification
DROP SCHEMA IF EXISTS vidgift_import CASCADE;
DROP SERVER IF EXISTS vidgift_server CASCADE;
DROP EXTENSION IF EXISTS wrappers CASCADE;
```

### Remove Backup Schema (After 30 Days)
```sql
-- Run in TWL when confident migration is stable
DROP SCHEMA IF EXISTS twl_backup_before_migration CASCADE;
```

---

## 🔄 Rollback Commands (Emergency Only)

### Restore from Backup Schema
```sql
-- If migration failed and you need to rollback
DO $$
DECLARE
  table_record RECORD;
BEGIN
  FOR table_record IN 
    SELECT tablename 
    FROM pg_tables 
    WHERE schemaname = 'twl_backup_before_migration'
  LOOP
    -- Drop current table
    EXECUTE format('DROP TABLE IF EXISTS public.%I CASCADE', table_record.tablename);
    
    -- Restore from backup
    EXECUTE format(
      'CREATE TABLE public.%I AS SELECT * FROM twl_backup_before_migration.%I',
      table_record.tablename,
      table_record.tablename
    );
    
    RAISE NOTICE 'Restored table: %', table_record.tablename;
  END LOOP;
END;
$$;
```

---

## 📈 Performance Optimization

### Analyze Tables After Migration
```sql
-- Run in TWL after migration completes
ANALYZE VERBOSE;
```

### Update Statistics
```sql
-- Run in TWL to improve query performance
VACUUM ANALYZE;
```

### Rebuild Indexes
```sql
-- If queries are slow after migration
REINDEX DATABASE postgres;
```

---

## 🔍 Debugging Specific Issues

### Check for Duplicate Keys
```sql
-- Find tables with duplicate IDs
SELECT 
  tablename,
  COUNT(*) as duplicate_count
FROM (
  SELECT 
    tablename,
    id,
    COUNT(*) as cnt
  FROM pg_tables t
  CROSS JOIN LATERAL (
    SELECT id FROM public.tablename
  ) AS data
  GROUP BY tablename, id
  HAVING COUNT(*) > 1
) duplicates
GROUP BY tablename;
```

### Find Tables with NULL Primary Keys
```sql
-- Check for invalid data
DO $$
DECLARE
  table_record RECORD;
  null_count INTEGER;
BEGIN
  FOR table_record IN
    SELECT tablename
    FROM pg_tables
    WHERE schemaname = 'public'
  LOOP
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = table_record.tablename
        AND column_name = 'id'
    ) THEN
      EXECUTE format(
        'SELECT COUNT(*) FROM public.%I WHERE id IS NULL',
        table_record.tablename
      ) INTO null_count;
      
      IF null_count > 0 THEN
        RAISE WARNING 'Table % has % rows with NULL id', 
          table_record.tablename, null_count;
      END IF;
    END IF;
  END LOOP;
END;
$$;
```

---

## 📞 Support Queries

### Generate Migration Report for Support
```sql
-- Run this to generate comprehensive report
SELECT json_build_object(
  'migration_date', NOW(),
  'total_tables', (SELECT COUNT(*) FROM pg_tables WHERE schemaname = 'public'),
  'total_rows', (SELECT SUM(n_live_tup) FROM pg_stat_user_tables WHERE schemaname = 'public'),
  'database_size', pg_size_pretty(pg_database_size('postgres')),
  'tables_with_rls', (SELECT COUNT(*) FROM pg_tables WHERE schemaname = 'public' AND rowsecurity = true),
  'total_indexes', (SELECT COUNT(*) FROM pg_indexes WHERE schemaname = 'public')
) as migration_report;
```

---

**💡 Pro Tip**: Bookmark this page for quick reference during migration!
