# User Registration & Profile Creation Setup

## ✅ CURRENT STATE VERIFICATION

### What's Already Working:
1. ✅ **Database Table**: `profiles` table exists with proper structure
2. ✅ **Edge Function**: `handle-new-user` is deployed and functional
3. ✅ **Fallback Logic**: `getOrCreateProfile()` creates profiles on first login
4. ✅ **Auth Flow**: Signup/login works correctly
5. ✅ **Integration Logic**: CRM sync and welcome emails are coded

### What's Missing:
❌ **Database Webhook NOT configured** - Edge Function exists but nothing triggers it automatically

---

## 🎯 FINAL SETUP REQUIRED

To ensure **automatic profile creation on user signup**, you need to configure a **Supabase Database Webhook**.

### OPTION A: Configure Database Webhook (RECOMMENDED)

**Steps to complete in Supabase Dashboard:**

1. **Navigate to Database Webhooks:**
   - Go to: `Supabase Dashboard` → `Database` → `Webhooks`
   - Click: `"Create a new hook"` or `"Enable webhooks"`

2. **Configure the Webhook:**
   ```
   Name: handle-new-user-webhook
   Table: auth.users
   Events: ✅ INSERT (check ONLY this box)
   Type: Supabase Edge Function
   Edge Function: handle-new-user
   ```

3. **Save and Test:**
   - Click `"Create webhook"`
   - Test by creating a new user account
   - Check logs: `Supabase Dashboard` → `Edge Functions` → `handle-new-user` → `Logs`

### OPTION B: Use Auth Hooks (ALTERNATIVE)

**Steps to complete in Supabase Dashboard:**

1. **Navigate to Auth Hooks:**
   - Go to: `Supabase Dashboard` → `Authentication` → `Hooks`

2. **Enable Custom Hook:**
   ```
   Hook: Custom (or "Send custom access token")
   Enabled: ✅ ON
   URL: https://[your-project-ref].supabase.co/functions/v1/handle-new-user
   Secret: (leave blank or add a secret for security)
   ```

3. **Save and Test:**
   - Click `"Save"`
   - Create a new test user
   - Verify profile is created automatically

---

## 📊 VERIFICATION CHECKLIST

After configuring the webhook, verify everything works:

### 1. Test User Registration
```sql
-- Check if webhook is registered
SELECT * FROM supabase_functions.hooks;
```

### 2. Create Test User
- Register a new user via the UI
- Check browser console for any errors

### 3. Verify Profile Creation
```sql
-- Verify profile was created automatically
SELECT 
  id, 
  email, 
  full_name, 
  plan, 
  created_at
FROM profiles
ORDER BY created_at DESC
LIMIT 5;
```

### 4. Check Edge Function Logs
- Go to: `Supabase Dashboard` → `Edge Functions` → `handle-new-user` → `Logs`
- Look for: `"Profile created successfully"`

### 5. Verify CRM Sync (if configured)
```sql
-- Check if CRM lead ID was set
SELECT 
  id, 
  email, 
  crm_lead_id,
  created_at
FROM profiles
WHERE crm_lead_id IS NOT NULL
ORDER BY created_at DESC;
```

---

## 🔧 TROUBLESHOOTING

### Issue: Webhook Not Triggering

**Possible Causes:**
1. Webhook not enabled in dashboard
2. Wrong table selected (should be `auth.users`)
3. Wrong event selected (should be `INSERT` only)
4. Edge Function not deployed

**Solutions:**
```bash
# Verify Edge Function is deployed
supabase functions list

# Check Edge Function logs
# Go to Supabase Dashboard → Edge Functions → handle-new-user → Logs
```

### Issue: Profile Not Created

**Check:**
1. Edge Function logs for errors
2. Database permissions for `profiles` table
3. RLS policies allow profile creation

**Fix RLS if needed:**
```sql
-- Ensure service role can insert profiles
CREATE POLICY "Service role can insert profiles" ON profiles
FOR INSERT
WITH CHECK (true);
```

### Issue: CRM/Email Not Working

**Check:**
1. Environment variables are set:
   - `NINJAPIPE_API_KEY`
   - `TARVENT_API_KEY`
2. Edge Function secrets are configured:
   ```bash
   supabase secrets list
   ```

**Set secrets if missing:**
```bash
supabase secrets set NINJAPIPE_API_KEY=your_key_here
supabase secrets set TARVENT_API_KEY=your_key_here
```

---

## 🎉 SUCCESS CRITERIA

When everything is working correctly:

1. ✅ New user signs up
2. ✅ Profile record created automatically in `profiles` table
3. ✅ CRM contact created in NinjaPipe (if configured)
4. ✅ Welcome email sent via Tarvent (if configured)
5. ✅ User can immediately log in and use the app
6. ✅ No manual profile creation needed

---

## 📝 MANUAL FALLBACK

If webhook configuration is delayed, the system will still work via fallback:

1. User signs up → `auth.users` record created
2. User logs in → `getOrCreateProfile()` creates profile
3. Profile created on first login (slight delay but functional)

**Note:** This fallback means:
- ⚠️ CRM sync happens on first login, not immediately on signup
- ⚠️ Welcome email may be delayed
- ⚠️ Profile data not available until first login

---

## 🔐 SECURITY NOTES

1. **Edge Function is publicly accessible** - This is intentional for webhooks
2. **Webhook validation** - Consider adding webhook signature verification
3. **Rate limiting** - Supabase handles this automatically
4. **Service role key** - Edge Function uses service role for privileged operations

---

## 📚 REFERENCE LINKS

- [Supabase Database Webhooks Docs](https://supabase.com/docs/guides/database/webhooks)
- [Supabase Auth Hooks Docs](https://supabase.com/docs/guides/auth/auth-hooks)
- [Supabase Edge Functions Docs](https://supabase.com/docs/guides/functions)

---

## ✅ NEXT STEPS

1. **Configure webhook** using Option A or Option B above
2. **Test user registration** to verify automatic profile creation
3. **Check logs** to ensure CRM/email integrations work
4. **Monitor** for any errors in production

Once webhook is configured, new users will automatically:
- Have profiles created in the `profiles` table
- Be synced to NinjaPipe CRM
- Receive welcome emails via Tarvent
- Have all services able to reference their data immediately

---

**Last Updated:** 2025-11-24
**Status:** Edge Function deployed, awaiting webhook configuration
