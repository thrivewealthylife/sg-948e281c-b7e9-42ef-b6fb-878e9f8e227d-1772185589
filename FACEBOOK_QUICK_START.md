# Facebook Data Deletion - Quick Start Guide

## ⚡ 3-Minute Setup

### Prerequisites
✅ Facebook App Created
✅ Facebook Login configured in your app
✅ Access to Facebook Developer Dashboard

---

## Step 1: Get Your App Secret (1 minute)

1. Go to https://developers.facebook.com/apps/
2. Select your app
3. Click **Settings** → **Basic**
4. Find **App Secret** → Click **Show**
5. Re-enter your Facebook password if prompted
6. **Copy the App Secret** (looks like: `a1b2c3d4e5f6...`)

---

## Step 2: Update Environment Variables (30 seconds)

### Local Development
Edit `.env.local`:
```bash
FACEBOOK_APP_SECRET=paste_your_actual_app_secret_here
```

### Production (Vercel)
```bash
# Via Vercel Dashboard:
Settings → Environment Variables → Add New
Name: FACEBOOK_APP_SECRET
Value: paste_your_actual_app_secret_here
Environment: Production
```

---

## Step 3: Test Locally (1 minute)

```bash
# 1. Update test script with your App Secret
# Edit test-facebook-deletion.js line 15:
const FACEBOOK_APP_SECRET = 'your_actual_app_secret_here';

# 2. Run tests
node test-facebook-deletion.js

# Expected output:
# ✅ GET REQUEST TEST PASSED
# ✅ POST REQUEST TEST PASSED
# ✅ STATUS URL TEST PASSED
# 🎉 ALL TESTS PASSED
```

---

## Step 4: Deploy to Production (30 seconds)

```bash
# If using Vercel (auto-deploys on push):
git add .
git commit -m "feat: Configure Facebook Data Deletion"
git push origin main

# Or manual deploy:
vercel --prod
```

---

## Step 5: Submit to Facebook (30 seconds)

1. Go to https://developers.facebook.com/apps/
2. Select your app → **Settings** → **Basic**
3. Scroll to **Data Deletion Request URL**
4. Enter: `https://thrivewealthylife.com/api/webhooks/facebook-data-deletion`
5. Click **Save Changes**

**Facebook will verify immediately and show:**
✅ "URL saved successfully" → You're done!
❌ "Bad Response Code" → Check App Secret in production

---

## ✅ Verification Checklist

Before submitting to Facebook:

- [ ] App Secret added to `.env.local`
- [ ] App Secret added to Vercel Environment Variables
- [ ] Server restarted after environment variable update
- [ ] Local tests pass (all 3 tests ✅)
- [ ] Code deployed to production
- [ ] Production URL is accessible via HTTPS

---

## 🆘 Troubleshooting

### "Bad Response Code" from Facebook
**Cause:** App Secret mismatch or not deployed
**Fix:** 
1. Verify App Secret matches exactly (no spaces)
2. Check it's deployed to production (not just local)
3. Restart Vercel deployment

### Tests fail locally
**Cause:** Environment variable not loaded
**Fix:** Restart your dev server (`npm run dev`)

### POST test shows "Invalid signed request"
**Cause:** Wrong App Secret in test script
**Fix:** Copy-paste App Secret again (check for extra spaces)

---

## 📊 Monitor Deletions

Check deletion requests in your database:

```sql
SELECT 
  facebook_user_id,
  confirmation_code,
  status,
  requested_at
FROM data_deletion_requests
ORDER BY requested_at DESC
LIMIT 10;
```

---

## 📚 Full Documentation

For detailed information, see:
- [Complete Setup Guide](./FACEBOOK_DATA_DELETION_SETUP.md)
- [Deployment Checklist](./FACEBOOK_DEPLOYMENT_CHECKLIST.md)
- [Test Script Documentation](./test-facebook-deletion.js)

---

**Current Status:** ⏳ Awaiting real App Secret configuration

Once you complete Step 2, you'll be ready to test and deploy! 🚀
