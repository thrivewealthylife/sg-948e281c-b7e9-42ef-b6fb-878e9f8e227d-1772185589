# 🚀 VidGift to TWL - Foreign Data Wrapper Migration Guide

## 📋 Overview

This guide walks you through migrating **all 80+ tables** from VidGift to TWL using Supabase's Foreign Data Wrapper (FDW) feature. This method directly connects the two databases and copies data without downloading files.

---

## ⏱️ Estimated Time

**30-60 minutes** depending on your data size

---

## 🔧 Prerequisites

Before starting, ensure you have:

1. ✅ **VidGift Supabase Credentials**
   - Project Reference ID (e.g., `abcdefghijklmnop`)
   - Database Password
   - Host: `db.[PROJECT_REF].supabase.co`

2. ✅ **TWL Supabase Admin Access**
   - Full access to SQL Editor
   - Ability to create extensions

3. ✅ **Network Connectivity**
   - Both databases can communicate over the internet
   - No firewall blocking port 5432

4. ✅ **Backup Safety Net**
   - Recent backup of TWL (just in case)
   - VidGift database remains intact during migration

---

## 🎯 Migration Strategy

### **What This Script Does:**

1. **Connects TWL → VidGift** using Foreign Data Wrapper
2. **Imports all VidGift tables** as foreign references
3. **Creates backup** of current TWL data (safety measure)
4. **Copies all data** from VidGift tables to TWL local tables
5. **Recreates constraints** (primary keys, foreign keys, indexes)
6. **Enables RLS policies** for security
7. **Verifies migration** success with detailed report
8. **Cleans up** foreign connections

### **What You Need to Do Manually:**

- Replace placeholders with actual VidGift credentials
- Review verification reports at each step
- Test critical application features after migration

---

## 📝 Step-by-Step Instructions

### **STEP 1: Prepare Your Credentials**

Open the `VIDGIFT_TO_TWL_FDW_MIGRATION.sql` file and find these placeholders:

```sql
-- Replace these 2 placeholders throughout the file:
[VIDGIFT_PROJECT_REF]   → Your VidGift project reference (e.g., abcdefghijklmnop)
[VIDGIFT_DB_PASSWORD]   → Your VidGift database password
```

**🔍 How to Find Your VidGift Credentials:**

1. Go to **VidGift Supabase Dashboard**
2. Click **Project Settings** → **Database**
3. Copy:
   - **Host**: Extract project ref from `db.[PROJECT_REF].supabase.co`
   - **Password**: Click "Show password" button

### **STEP 2: Replace Placeholders in Script**

Use Find & Replace in your text editor:

1. **Find**: `[VIDGIFT_PROJECT_REF]`
   **Replace**: Your actual project ref (e.g., `abcdefghijklmnop`)

2. **Find**: `[VIDGIFT_DB_PASSWORD]`
   **Replace**: Your actual database password

**⚠️ CRITICAL**: Make sure you replace **ALL occurrences** (there are 4 of them)

### **STEP 3: Open TWL SQL Editor**

1. Go to **TWL Supabase Dashboard**
2. Navigate to **SQL Editor**
3. Click **New Query**

### **STEP 4: Run Migration Script**

**Option A: Run Entire Script at Once (Recommended)**

1. Copy the **entire** `VIDGIFT_TO_TWL_FDW_MIGRATION.sql` file
2. Paste into TWL SQL Editor
3. Click **Run** button
4. Wait for completion (10-30 minutes depending on data size)
5. Review output messages and verification reports

**Option B: Run Step-by-Step (Safer for Debugging)**

Run each section separately (marked by `STEP 1`, `STEP 2`, etc.):

1. Copy **STEP 1** section only
2. Paste and run
3. Verify success in output
4. Move to **STEP 2**
5. Repeat until all steps complete

**💡 Pro Tip**: Option B is better if you want to verify each step or if the full script times out.

### **STEP 5: Monitor Progress**

Watch the output panel for:

```
NOTICE: Connection to VidGift successful!
NOTICE: TWL backup completed!
NOTICE: Migrated 1500 rows to table: users
NOTICE: Migrated 3200 rows to table: profiles
...
NOTICE: ========================================
NOTICE: MIGRATION SUMMARY
NOTICE: Total tables: 80
NOTICE: Successful: 78
NOTICE: Failed: 2
NOTICE: ========================================
```

**⚠️ If You See Errors:**
- Note which table failed
- Check if table has special constraints or data types
- You can manually migrate failed tables later

### **STEP 6: Review Verification Report**

After the script completes, you'll see:

```sql
-- Table-by-table breakdown
table_name          | row_count | table_size
--------------------|-----------|------------
users               | 1500      | 256 kB
profiles            | 1500      | 384 kB
courses             | 450       | 128 kB
...
```

**✅ Verify:**
- Row counts match VidGift (approximately)
- All critical tables are present
- No tables show 0 rows unexpectedly

### **STEP 7: Test Application Features**

Before declaring success, test these critical features:

1. **Authentication**
   - [ ] Users can log in
   - [ ] User profiles load correctly
   - [ ] Password reset works

2. **Core Features**
   - [ ] Main dashboard loads
   - [ ] User-specific data displays correctly
   - [ ] Creating/updating records works

3. **Relationships**
   - [ ] Joined data queries work (e.g., user → courses)
   - [ ] Foreign key relationships are intact

4. **Performance**
   - [ ] Pages load at normal speed
   - [ ] No unusual database errors in logs

### **STEP 8: Update Application Config**

If migration is successful, update your application:

1. **Environment Variables**
   ```bash
   # Update .env or deployment config
   SUPABASE_URL=https://rhvxzapoiowfspqvnkcm.supabase.co
   SUPABASE_ANON_KEY=[TWL_ANON_KEY]
   ```

2. **Hard-coded References**
   - Search codebase for any VidGift URLs
   - Replace with TWL URLs

3. **API Keys**
   - Update any services pointing to VidGift
   - Test webhooks and integrations

---

## 🔍 Troubleshooting

### **Problem: "Connection to VidGift failed"**

**Solutions:**
1. Verify VidGift credentials are correct
2. Check if VidGift database is paused (unpause it)
3. Ensure no firewall blocking port 5432
4. Try connecting from different network

### **Problem: "Table migration failed"**

**Solutions:**
1. Check if table has special data types (arrays, JSON)
2. Manually migrate failed table:
   ```sql
   CREATE TABLE public.failed_table AS 
   SELECT * FROM vidgift_import.failed_table;
   ```
3. Check for conflicting data (duplicate keys)

### **Problem: "Out of memory" or timeout**

**Solutions:**
1. Run script in smaller batches:
   ```sql
   -- Migrate 10 tables at a time
   SELECT migrate_table_data('table_1');
   SELECT migrate_table_data('table_2');
   -- ... etc
   ```
2. Increase query timeout in Supabase settings
3. Consider using pg_dump method instead for very large databases

### **Problem: "Foreign key constraint failed"**

**Solutions:**
1. This is normal - foreign keys are recreated in STEP 10
2. If specific FK fails, manually recreate:
   ```sql
   ALTER TABLE child_table
   ADD CONSTRAINT fk_name
   FOREIGN KEY (parent_id) REFERENCES parent_table(id);
   ```

---

## ✅ Post-Migration Checklist

After successful migration, complete these tasks:

- [ ] **Verification Report Reviewed**
- [ ] **Application Testing Completed**
- [ ] **Environment Variables Updated**
- [ ] **Hard-coded URLs Replaced**
- [ ] **Webhooks Reconfigured**
- [ ] **API Keys Updated**
- [ ] **Team Notified of Migration**
- [ ] **Documentation Updated**
- [ ] **VidGift Backup Created** (before deleting)
- [ ] **Monitor Production for 48 Hours**

---

## 🗑️ Cleanup (After 30 Days)

Once you're confident the migration is stable:

1. **Archive VidGift Project**
   - Go to VidGift Supabase Dashboard
   - Project Settings → General
   - Click "Pause Project" (keeps data, stops billing)

2. **Delete TWL Backup Schema**
   ```sql
   DROP SCHEMA IF EXISTS twl_backup_before_migration CASCADE;
   ```

3. **Update Documentation**
   - Mark VidGift as deprecated
   - Update internal wikis/guides

---

## 🆘 Need Help?

If you encounter issues:

1. **Check Supabase Logs**
   - TWL Dashboard → Logs → Database
   - Look for specific error messages

2. **Review Migration Output**
   - Save the SQL output messages
   - Look for NOTICE and WARNING messages

3. **Manual Verification Query**
   ```sql
   -- Compare table counts
   SELECT 
     COUNT(*) as twl_tables
   FROM pg_tables 
   WHERE schemaname = 'public';
   
   -- Should match VidGift table count
   ```

4. **Ask for Assistance**
   - I can help debug specific table failures
   - Share error messages for targeted solutions

---

## 📊 Migration Performance Tips

For optimal migration speed:

1. **Run during low-traffic hours** (fewer locks on VidGift)
2. **Disable application access** to TWL during migration
3. **Increase Supabase compute** temporarily if available
4. **Monitor network latency** between databases

---

## 🎉 Success Indicators

You'll know migration is successful when:

✅ All tables show in verification report  
✅ Row counts match VidGift (±5% is normal)  
✅ Application loads without errors  
✅ User authentication works perfectly  
✅ All features function as expected  
✅ No unusual error logs  

---

**Ready to migrate? Let me know if you have any questions before starting!**
