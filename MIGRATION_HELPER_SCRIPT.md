# VidGift → TWL Migration Helper Script

## 🎯 Goal
Migrate all 80 tables from VidGift to Thrive Wealthy Life efficiently and safely.

---

## 📋 Pre-Migration Checklist

- [ ] **Backup TWL database** (in case you need to rollback)
- [ ] **List all 80 tables** in VidGift project
- [ ] **Verify VidGift connection details** (project ref, password)
- [ ] **Verify TWL connection details** (project ref, password)
- [ ] **Estimate total data size** (check row counts)
- [ ] **Schedule maintenance window** (if needed for production)

---

## 🚀 Recommended Migration Method

### **Method 1: Supabase Dashboard (Easiest - Best for <10GB)**

#### Step 1: Create Backup in VidGift
1. Go to VidGift Supabase Dashboard
2. Navigate to **Database → Backups**
3. Click **"Create Manual Backup"**
4. Wait for backup to complete (may take 10-30 minutes)
5. Click **"Download Backup"** and save the `.sql` file

#### Step 2: Restore to TWL
1. Go to TWL Supabase Dashboard
2. Navigate to **Database → SQL Editor**
3. Click **"New Query"**
4. Paste the contents of your backup `.sql` file
5. Click **"Run"** (this may take several minutes)
6. Wait for completion message

---

### **Method 2: pg_dump via Terminal (Most Reliable - Best for >10GB)**

#### Step 1: Get Connection Strings
**VidGift Connection String:**
```
postgresql://postgres:[VIDGIFT_PASSWORD]@db.[VIDGIFT_PROJECT_REF].supabase.co:5432/postgres
```

**TWL Connection String:**
```
postgresql://postgres:[TWL_PASSWORD]@db.[TWL_PROJECT_REF].supabase.co:5432/postgres
```

#### Step 2: Export from VidGift
```bash
# Full database dump
pg_dump "postgresql://postgres:[VIDGIFT_PASSWORD]@db.[VIDGIFT_PROJECT_REF].supabase.co:5432/postgres" \
  --clean \
  --if-exists \
  --schema=public \
  > vidgift_full_backup.sql

# Or data-only (if tables already exist in TWL)
pg_dump "postgresql://postgres:[VIDGIFT_PASSWORD]@db.[VIDGIFT_PROJECT_REF].supabase.co:5432/postgres" \
  --data-only \
  --schema=public \
  > vidgift_data_only.sql
```

#### Step 3: Import to TWL
```bash
# Full import (structure + data)
psql "postgresql://postgres:[TWL_PASSWORD]@db.[TWL_PROJECT_REF].supabase.co:5432/postgres" \
  < vidgift_full_backup.sql

# Or data-only import
psql "postgresql://postgres:[TWL_PASSWORD]@db.[TWL_PROJECT_REF].supabase.co:5432/postgres" \
  < vidgift_data_only.sql
```

---

### **Method 3: Supabase CLI (Most Professional)**

#### Step 1: Install Supabase CLI
```bash
npm install -g supabase
```

#### Step 2: Authenticate
```bash
supabase login
```

#### Step 3: Export from VidGift
```bash
# Link to VidGift project
supabase link --project-ref [VIDGIFT_PROJECT_REF]

# Dump database
supabase db dump --data-only -f vidgift_data.sql

# Or full dump (structure + data)
supabase db dump -f vidgift_full.sql
```

#### Step 4: Import to TWL
```bash
# Link to TWL project
supabase link --project-ref rhvxzapoiowfspqvnkcm

# Apply migration
supabase db push vidgift_full.sql

# Or use psql
psql "postgresql://postgres:[TWL_PASSWORD]@db.rhvxzapoiowfspqvnkcm.supabase.co:5432/postgres" \
  < vidgift_full.sql
```

---

## 🔍 Verification Steps

### 1. Count Tables
Run in both VidGift and TWL SQL Editors:
```sql
SELECT COUNT(*) as total_tables
FROM pg_tables
WHERE schemaname = 'public';
```
**Expected:** Both should show **80 tables**

### 2. Compare Row Counts
Run in both projects:
```sql
SELECT 
    tablename,
    n_live_tup as row_count
FROM pg_stat_user_tables
WHERE schemaname = 'public'
ORDER BY n_live_tup DESC;
```
**Expected:** Row counts should match for each table

### 3. Check Foreign Keys
```sql
SELECT COUNT(*) as total_foreign_keys
FROM information_schema.table_constraints
WHERE constraint_type = 'FOREIGN KEY'
    AND table_schema = 'public';
```

### 4. Verify RLS Policies
```sql
SELECT 
    tablename,
    COUNT(*) as policy_count
FROM pg_policies
WHERE schemaname = 'public'
GROUP BY tablename
ORDER BY tablename;
```

---

## 🐛 Common Issues & Solutions

### Issue 1: Foreign Key Constraint Violations
**Solution:**
```sql
-- Temporarily disable foreign key checks
SET session_replication_role = 'replica';

-- Run your INSERT/COPY commands here

-- Re-enable foreign key checks
SET session_replication_role = 'origin';
```

### Issue 2: Duplicate Key Errors
**Solution:**
```sql
-- Truncate tables in correct order (children before parents)
TRUNCATE TABLE child_table CASCADE;
```

### Issue 3: Sequence Out of Sync
**Solution:** Run after migration:
```sql
-- Reset all sequences to max ID
SELECT 
    'SELECT setval(''' || 
    pg_get_serial_sequence(table_schema || '.' || table_name, column_name) || 
    ''', (SELECT COALESCE(MAX(' || column_name || '), 1) FROM ' || 
    table_schema || '.' || table_name || '), true);' as reset_command
FROM information_schema.columns
WHERE table_schema = 'public'
    AND column_default LIKE 'nextval%'
ORDER BY table_name;
```

### Issue 4: UUID Extension Missing
**Solution:**
```sql
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
```

---

## 📊 Migration Timeline Estimate

| Data Size | Method | Estimated Time |
|-----------|--------|----------------|
| < 1GB | Dashboard | 10-20 minutes |
| 1-10GB | pg_dump | 20-60 minutes |
| 10-50GB | pg_dump | 1-3 hours |
| > 50GB | Supabase CLI | 3-8 hours |

---

## ✅ Post-Migration Checklist

- [ ] All 80 tables present in TWL
- [ ] Row counts match VidGift exactly
- [ ] Foreign keys working correctly
- [ ] RLS policies applied
- [ ] Sequences reset
- [ ] Test user login/registration
- [ ] Test pillar data loading
- [ ] Test file uploads
- [ ] Test payment flows
- [ ] Verify email delivery
- [ ] Check API integrations
- [ ] Monitor error logs for 24 hours

---

## 🆘 Need Help?

If you encounter issues during migration:

1. **Check Supabase Dashboard Logs:**
   - Database → Logs
   - Look for error messages

2. **Run Verification Queries:**
   - Use queries from `VIDGIFT_TO_TWL_FULL_MIGRATION.sql`

3. **Rollback if Needed:**
   - Restore TWL from your pre-migration backup

---

## 📝 Migration Log Template

```
Migration Date: [DATE]
Migration Method: [Dashboard/pg_dump/CLI]
VidGift Project Ref: [REF]
TWL Project Ref: rhvxzapoiowfspqvnkcm

Tables Migrated: __ / 80
Total Rows Migrated: __________
Migration Duration: __ hours __ minutes

Issues Encountered:
- [List any issues]

Resolution Steps:
- [List solutions applied]

Final Status: [SUCCESS/PARTIAL/FAILED]
```
