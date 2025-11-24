# Supabase Webhook Configuration Guide

## 🎯 Quick Setup: 5 Minutes

This guide shows you exactly how to configure the Database Webhook in your Supabase Dashboard to enable automatic profile creation on user signup.

---

## 📋 PREREQUISITES

Before you start, ensure:
1. ✅ You're logged into Supabase Dashboard
2. ✅ You have admin access to your project
3. ✅ Edge Function `handle-new-user` is deployed (already done ✅)

---

## 🚀 STEP-BY-STEP CONFIGURATION

### STEP 1: Navigate to Database Webhooks

1. Open your Supabase Dashboard
2. Select your project: **Thrive Wealthy Life**
3. In the left sidebar, click: **Database** → **Webhooks**
4. Click: **"Create a new hook"** or **"Enable webhooks"**

---

### STEP 2: Configure Webhook Settings

Fill in the webhook configuration form with these **exact values**:

```
┌─────────────────────────────────────────┐
│ Webhook Configuration                    │
├─────────────────────────────────────────┤
│ Name:           handle-new-user-webhook  │
│ Enabled:        ✅ ON                    │
│ Schema:         auth                     │
│ Table:          users                    │
│ Events:         ✅ INSERT                │
│                 ☐ UPDATE                 │
│                 ☐ DELETE                 │
│ Webhook Type:   Supabase Edge Function   │
│ Edge Function:  handle-new-user          │
│ Timeout:        5000ms (default)         │
└─────────────────────────────────────────┘
```

**CRITICAL SETTINGS:**
- ✅ **Events**: Check **ONLY** `INSERT` (uncheck UPDATE and DELETE)
- ✅ **Table**: Must be `auth.users` (not `public.profiles`)
- ✅ **Type**: Select `Supabase Edge Function`
- ✅ **Function**: Choose `handle-new-user` from dropdown

---

### STEP 3: Save and Verify

1. Click **"Create webhook"** or **"Save"**
2. You should see a success message
3. The webhook will appear in your webhooks list as **"Enabled"**

---

## 🧪 TESTING THE WEBHOOK

### Test 1: Create a New User

1. **Register a new test user** via your app's signup form:
   ```
   Email: test-webhook@example.com
   Password: TestPassword123!
   Full Name: Test User
   ```

2. **Check the Edge Function logs**:
   - Go to: `Dashboard` → `Edge Functions` → `handle-new-user` → `Logs`
   - Look for: `"Profile created successfully"`

3. **Verify profile was created**:
   - Go to: `Dashboard` → `Table Editor` → `profiles`
   - Search for: `test-webhook@example.com`
   - Verify the profile exists with correct data

---

### Test 2: Check Database Record

Run this SQL query in the SQL Editor:

```sql
-- Check if webhook triggered profile creation
SELECT 
  p.id,
  p.email,
  p.full_name,
  p.plan,
  p.crm_lead_id,
  p.created_at,
  u.created_at as auth_user_created_at
FROM profiles p
JOIN auth.users u ON p.id = u.id
WHERE p.email = 'test-webhook@example.com';
```

**Expected Result:**
- Profile record exists
- `created_at` timestamps should be very close (within seconds)
- `crm_lead_id` should be set (if NinjaPipe is configured)

---

### Test 3: Verify CRM Sync (if configured)

**Check NinjaPipe Dashboard:**
1. Log into NinjaPipe
2. Go to: Contacts
3. Search for: `test-webhook@example.com`
4. Verify contact was created with tags: `new_signup`, `thrive_wealthy_life`

---

### Test 4: Verify Email Sent (if configured)

**Check Tarvent Dashboard:**
1. Log into Tarvent
2. Go to: Email Logs or Sent Emails
3. Search for: `test-webhook@example.com`
4. Verify welcome email was sent

---

## 🐛 TROUBLESHOOTING

### Problem: Webhook Not Firing

**Symptoms:**
- New users created but no Edge Function logs
- Profiles not created automatically
- No CRM sync happening

**Solution:**
1. Verify webhook is **enabled** in dashboard
2. Check webhook table is `auth.users` (not `public.users`)
3. Check event is set to `INSERT` only
4. Restart the webhook by toggling it off/on

---

### Problem: Edge Function Errors

**Symptoms:**
- Edge Function logs show errors
- Profile creation fails
- 500 errors in logs

**Solution:**
1. **Check Edge Function logs** for error details
2. **Verify environment variables** are set:
   ```bash
   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   NINJAPIPE_API_KEY=your-ninjapipe-key (optional)
   TARVENT_API_KEY=your-tarvent-key (optional)
   ```
3. **Check RLS policies** allow profile creation:
   ```sql
   -- Grant service role profile creation access
   CREATE POLICY "Service role can manage profiles"
   ON profiles FOR ALL
   USING (true)
   WITH CHECK (true);
   ```

---

### Problem: Duplicate Profiles

**Symptoms:**
- Multiple profile records for same user
- Primary key violations

**Solution:**
1. **Check webhook is configured only once**
2. **Verify Edge Function checks for existing profiles**:
   ```typescript
   // This check is already in the code ✅
   const { data: existingProfile } = await supabase
     .from("profiles")
     .select("id")
     .eq("id", user.id)
     .maybeSingle();

   if (existingProfile) {
     return; // Skip creation
   }
   ```
3. **Add unique constraint** to profiles table (already exists ✅)

---

### Problem: CRM/Email Not Working

**Symptoms:**
- Profile created but no CRM contact
- No welcome email sent
- Edge Function logs show "API key not configured"

**Solution:**
1. **Set Edge Function secrets**:
   ```bash
   # Via Supabase CLI
   supabase secrets set NINJAPIPE_API_KEY=your_key_here
   supabase secrets set TARVENT_API_KEY=your_key_here
   
   # Or via Dashboard
   # Edge Functions → Settings → Secrets → Add new secret
   ```

2. **Verify API keys are valid**:
   - Test NinjaPipe API: [NinjaPipe API Docs](https://docs.ninjapipe.com)
   - Test Tarvent API: [Tarvent API Docs](https://tarvent.com/api-docs)

3. **Check API responses** in Edge Function logs

---

## 📊 MONITORING

### Webhook Health Check

**Daily Monitoring:**
1. Go to: `Dashboard` → `Database` → `Webhooks`
2. Check: **"Status"** column shows **"Enabled"**
3. Review: **"Last triggered"** timestamp

**Query to monitor:**
```sql
-- Check recent user signups vs profile creation
SELECT 
  DATE(u.created_at) as signup_date,
  COUNT(DISTINCT u.id) as total_signups,
  COUNT(DISTINCT p.id) as profiles_created,
  (COUNT(DISTINCT p.id) * 100.0 / COUNT(DISTINCT u.id)) as success_rate
FROM auth.users u
LEFT JOIN profiles p ON u.id = p.id
WHERE u.created_at >= NOW() - INTERVAL '7 days'
GROUP BY DATE(u.created_at)
ORDER BY signup_date DESC;
```

**Expected:** Success rate should be ~100%

---

### Edge Function Monitoring

**Check logs regularly:**
```bash
# View recent logs
supabase functions logs handle-new-user

# Or in Dashboard:
# Edge Functions → handle-new-user → Logs → Real-time
```

**Look for:**
- ✅ `"Profile created successfully"`
- ✅ `"CRM sync successful"`
- ✅ `"Welcome email sent successfully"`
- ❌ Any error messages

---

## 🔄 ALTERNATIVE: Auth Hooks Method

If Database Webhooks don't work for your setup, use Auth Hooks instead:

### Configure Auth Hook:

1. Go to: `Dashboard` → `Authentication` → `Hooks`
2. Enable: **"Send custom access token"** hook
3. Configure:
   ```
   Name: handle-new-user-auth-hook
   Enabled: ✅ ON
   Hook: Custom
   URL: https://[your-project-ref].supabase.co/functions/v1/handle-new-user
   Secret: (optional, add for security)
   Events: user.created
   ```
4. Save configuration

**Note:** Auth Hooks trigger on `user.created` event from Supabase Auth, which is equivalent to the webhook approach.

---

## ✅ SUCCESS CHECKLIST

Verify everything is working:

- [ ] Webhook configured and enabled
- [ ] Edge Function deployed and accessible
- [ ] Test user registration creates profile automatically
- [ ] Edge Function logs show successful execution
- [ ] CRM sync working (if configured)
- [ ] Welcome emails sending (if configured)
- [ ] No errors in Edge Function logs
- [ ] Monitoring queries show 100% success rate

---

## 📚 ADDITIONAL RESOURCES

- [Supabase Webhooks Documentation](https://supabase.com/docs/guides/database/webhooks)
- [Supabase Edge Functions Documentation](https://supabase.com/docs/guides/functions)
- [Supabase Auth Hooks Documentation](https://supabase.com/docs/guides/auth/auth-hooks)
- [NinjaPipe CRM API Documentation](https://docs.ninjapipe.com)
- [Tarvent Email API Documentation](https://tarvent.com/api-docs)

---

## 🎉 COMPLETION

Once configured, your user registration flow will work automatically:

```
User Signs Up
     ↓
auth.users record created
     ↓
Webhook triggers Edge Function
     ↓
Profile created in profiles table
     ↓
CRM sync (NinjaPipe)
     ↓
Welcome email sent (Tarvent)
     ↓
User can immediately log in and use the app
```

**All services can now reference the `profiles` table reliably!**

---

**Need Help?** Check the Edge Function logs and webhook status in your Supabase Dashboard.

**Last Updated:** 2025-11-24
