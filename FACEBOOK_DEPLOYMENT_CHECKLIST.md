# Facebook Data Deletion Deployment Checklist

## 🚀 Quick Start Guide

Follow these steps in order to successfully deploy and configure your Facebook Data Deletion callback.

---

## ✅ Step 1: Configure App Secret

### Get Your Facebook App Secret

1. Go to [Facebook Developers](https://developers.facebook.com/apps/)
2. Select your app
3. Navigate to **Settings** → **Basic**
4. Find **App Secret** and click **Show**
5. You may need to re-enter your Facebook password
6. Copy the App Secret (looks like: `a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6`)

### Update Environment Variables

**Local Development:**
```bash
# Edit .env.local
FACEBOOK_APP_SECRET=your_actual_app_secret_here
```

**Production (Vercel):**
```bash
# Option 1: Via Vercel Dashboard
1. Go to your project on Vercel
2. Settings → Environment Variables
3. Add: FACEBOOK_APP_SECRET = your_actual_app_secret_here
4. Save and redeploy

# Option 2: Via Vercel CLI
vercel env add FACEBOOK_APP_SECRET
# Paste your App Secret when prompted
# Select "Production" environment
vercel --prod
```

---

## ✅ Step 2: Deploy to Production

### Ensure Latest Code is Deployed

```bash
# Commit your changes
git add .
git commit -m "feat: Configure Facebook Data Deletion callback"
git push origin main

# Deploy to Vercel (auto-deploys on push if connected)
# Or manually:
vercel --prod
```

### Verify Deployment

Your endpoint should be accessible at:
```
https://thrivewealthylife.com/api/webhooks/facebook-data-deletion
```

Test it's responding:
```bash
curl https://thrivewealthylife.com/api/webhooks/facebook-data-deletion
# Should return: {"status":"ok","message":"..."}
```

---

## ✅ Step 3: Restart Your Server (If Testing Locally)

If you're testing locally first, restart your Next.js dev server to load the new environment variable:

```bash
# Stop the server (Ctrl+C)
# Then restart:
npm run dev
```

---

## ✅ Step 4: Run Tests

### Update Test Script

Edit `test-facebook-deletion.js`:
```javascript
const FACEBOOK_APP_SECRET = 'your_actual_app_secret_here'; // Replace with real value
```

### Run Tests

```bash
node test-facebook-deletion.js
```

### Expected Output

```
✅ GET REQUEST TEST PASSED
✅ POST REQUEST TEST PASSED - Your endpoint is ready for Facebook!
✅ STATUS URL TEST PASSED

🎉 ALL TESTS PASSED - Your endpoint is ready for Facebook!
```

### If Tests Fail

**GET Request Failed:**
- ❌ App not deployed or URL incorrect
- ❌ HTTPS not working
- **Fix:** Verify deployment URL and ensure HTTPS is enabled

**POST Request Failed:**
- ❌ `FACEBOOK_APP_SECRET` is still placeholder
- ❌ `FACEBOOK_APP_SECRET` doesn't match your Facebook app
- ❌ Environment variable not loaded (restart server)
- **Fix:** Double-check App Secret in both `.env.local` and production

---

## ✅ Step 5: Submit to Facebook

### Configure in Facebook App Dashboard

1. Go to [Facebook Developers](https://developers.facebook.com/apps/)
2. Select your app
3. Navigate to **Settings** → **Basic**
4. Scroll to **Data Deletion Request URL**
5. Enter: `https://thrivewealthylife.com/api/webhooks/facebook-data-deletion`
6. Click **Save Changes**

### Facebook Will Verify

Facebook will:
1. Send a GET request to verify the URL is accessible ✅
2. May send test POST requests with sample data ✅
3. Display success or error messages

### Expected Results

✅ **Success Message:** "URL saved successfully"
❌ **Error: Bad Response Code:** Check deployment and App Secret
❌ **Error: URL not accessible:** Check HTTPS and URL

---

## ✅ Step 6: Monitor Logs

### Check Deletion Requests

Query your database to see deletion requests:
```sql
SELECT * FROM data_deletion_requests 
ORDER BY requested_at DESC 
LIMIT 10;
```

### Check Server Logs

Monitor your Vercel deployment logs for:
```
[Facebook Data Deletion] GET request received
[Facebook Data Deletion] Processing deletion request for Facebook user: ...
[Facebook Data Deletion] Successfully processed deletion for user: ...
```

---

## 🔍 Troubleshooting

### Common Issues

| Issue | Cause | Solution |
|-------|-------|----------|
| "Bad Response Code" | App Secret incorrect | Verify App Secret matches Facebook |
| "URL not accessible" | Not deployed / HTTPS issue | Check deployment URL and SSL |
| Tests fail locally | Environment variable not loaded | Restart dev server |
| POST returns 500 error | Database connection issue | Check Supabase connection |

### Debug Mode

To enable detailed logging, check your Vercel logs:
```bash
vercel logs --follow
```

Look for `[Facebook Data Deletion]` prefixed messages.

---

## 📋 Verification Checklist

Before marking complete, verify:

- [ ] `FACEBOOK_APP_SECRET` in `.env.local` (local testing)
- [ ] `FACEBOOK_APP_SECRET` in Vercel Environment Variables (production)
- [ ] Latest code deployed to production
- [ ] Test script passes all tests
- [ ] GET request returns 200 OK
- [ ] POST request returns correct JSON format
- [ ] Facebook App Dashboard shows URL saved successfully
- [ ] Database table `data_deletion_requests` exists
- [ ] Test deletion request creates record in database

---

## 🎉 Success Criteria

Your Facebook Data Deletion callback is fully operational when:

✅ Facebook accepts your URL in App Dashboard
✅ Test script shows all tests passing
✅ GET requests return 200 OK
✅ POST requests return `{ url: "...", confirmation_code: "..." }`
✅ Deletion requests are logged in database
✅ User data is deleted from all tables

---

## 📚 Additional Resources

- [Facebook Data Deletion Callback Documentation](https://developers.facebook.com/docs/development/create-an-app/app-dashboard/data-deletion-callback)
- [Facebook Platform Policy](https://developers.facebook.com/policy)
- [Test Script Documentation](./test-facebook-deletion.js)
- [Setup Guide](./FACEBOOK_DATA_DELETION_SETUP.md)

---

## 🆘 Need Help?

If you encounter issues:

1. Check Vercel deployment logs
2. Verify environment variables in production
3. Run the test script for detailed diagnostics
4. Review Facebook's error messages carefully
5. Ensure App Secret matches exactly (no extra spaces)

**Status:** ⏳ Awaiting configuration of real Facebook App Secret
