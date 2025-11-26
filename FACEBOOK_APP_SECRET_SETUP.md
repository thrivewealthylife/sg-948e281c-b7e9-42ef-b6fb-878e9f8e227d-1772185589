# Facebook App Secret Setup - URGENT

## 🚨 Critical Issue

Your Facebook Data Deletion URL is being rejected because `FACEBOOK_APP_SECRET` in `.env.local` is set to a placeholder value.

## Quick Fix (5 Minutes)

### Step 1: Get Your Facebook App Secret

1. **Go to Facebook Developers Console**: https://developers.facebook.com/apps/
2. **Select your app** from the list
3. **Navigate to**: Settings → Basic (left sidebar)
4. **Find "App Secret"** in the page
5. **Click "Show"** button next to App Secret
6. **Enter your Facebook password** when prompted
7. **Copy the App Secret** (it's a long alphanumeric string)

Example of what an App Secret looks like:
```
a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6
```

### Step 2: Update Your `.env.local` File

1. Open `.env.local` in your project root
2. Find this line:
   ```env
   FACEBOOK_APP_SECRET=your_facebook_app_secret_here
   ```
3. Replace `your_facebook_app_secret_here` with your actual App Secret:
   ```env
   FACEBOOK_APP_SECRET=a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6
   ```

### Step 3: Deploy to Production

If using Vercel:

1. **Go to Vercel Dashboard**: https://vercel.com/dashboard
2. **Select your project**: Thrive Wealthy Life
3. **Go to**: Settings → Environment Variables
4. **Add new variable**:
   - **Key**: `FACEBOOK_APP_SECRET`
   - **Value**: Your actual App Secret (paste it)
   - **Environment**: Production, Preview, Development (select all)
5. **Click "Save"**
6. **Redeploy**: Go to Deployments → Click "..." on latest deployment → "Redeploy"

### Step 4: Test the Endpoint

After deploying with the correct App Secret:

```bash
curl -X GET https://thrivewealthylife.com/api/webhooks/facebook-data-deletion
```

Should still return:
```json
{"status":"ok","message":"Facebook Data Deletion Callback endpoint is active and ready to receive deletion requests."}
```

### Step 5: Resubmit to Facebook

1. Go back to Facebook App Dashboard
2. Settings → Basic
3. Data Deletion Request URL field
4. Paste: `https://thrivewealthylife.com/api/webhooks/facebook-data-deletion`
5. Click **Save Changes**

This time it should be accepted! ✅

---

## Why This Was Failing

Facebook's validation process:

1. ✅ **GET request test** - Your endpoint passed this (returns 200 OK)
2. ❌ **POST request test with signed_request** - Your endpoint failed this because:
   - Facebook sends a test POST with a `signed_request` parameter
   - Your endpoint tries to verify the signature using `FACEBOOK_APP_SECRET`
   - Since the secret was wrong (`your_facebook_app_secret_here`), verification failed
   - Endpoint returned error → Facebook rejected the URL

---

## Security Notes

⚠️ **CRITICAL SECURITY**:
- **NEVER** commit your App Secret to Git
- **NEVER** share your App Secret publicly
- `.env.local` is gitignored by default (good!)
- Only store in:
  - Local `.env.local` file
  - Production environment variables (Vercel/Netlify/etc)
  - Password manager (for backup)

---

## Troubleshooting

### Quick Test Script

Before submitting to Facebook, test your endpoint locally:

1. **Save the test script**: Copy `test-facebook-deletion.js` from your project root
2. **Update the App Secret**: Edit the script and replace `FACEBOOK_APP_SECRET` placeholder with your real App Secret
3. **Run the test**:
   ```bash
   node test-facebook-deletion.js
   ```
4. **Check results**: All tests should pass ✅

The script tests:
- ✅ GET request (Facebook's URL verification)
- ✅ POST request with signed_request (actual deletion flow)
- ✅ Status URL (deletion request tracking)

### Still getting "Bad Response Code" error?

1. **Verify the App Secret is correct**:
   - Go back to Facebook Developers
   - Re-copy the App Secret
   - Make sure there are no extra spaces or characters

2. **Check environment variable on production**:
   ```bash
   # If using Vercel CLI
   vercel env ls
   ```

3. **Check server logs** after Facebook tries to validate:
   - Vercel: https://vercel.com/dashboard → Your Project → View Function Logs
   - Look for `[Facebook Data Deletion]` log entries

4. **Test with a manual signed request** (advanced):
   ```javascript
   // Node.js test script
   const crypto = require('crypto');
   
   const appSecret = 'YOUR_REAL_APP_SECRET'; // Replace
   const data = {
     user_id: 'test_123',
     algorithm: 'HMAC-SHA256',
     issued_at: Math.floor(Date.now() / 1000)
   };
   
   const payload = Buffer.from(JSON.stringify(data))
     .toString('base64')
     .replace(/\+/g, '-')
     .replace(/\//g, '_')
     .replace(/=/g, '');
   
   const sig = crypto.createHmac('sha256', appSecret)
     .update(payload)
     .digest('base64')
     .replace(/\+/g, '-')
     .replace(/\//g, '_')
     .replace(/=/g, '');
   
   const signedRequest = `${sig}.${payload}`;
   
   console.log('Test signed_request:', signedRequest);
   
   // Send POST request
   fetch('https://thrivewealthylife.com/api/webhooks/facebook-data-deletion', {
     method: 'POST',
     headers: { 'Content-Type': 'application/json' },
     body: JSON.stringify({ signed_request: signedRequest })
   })
   .then(res => res.json())
   .then(data => console.log('Response:', data))
   .catch(err => console.error('Error:', err));
   ```

### Facebook App Secret Reset

If you accidentally exposed your App Secret:

1. Go to Facebook Developers Console
2. Settings → Basic
3. Click **Reset App Secret**
4. Update your `.env.local` and production environment variables
5. Redeploy

---

## Verification Checklist

After updating the App Secret:

- [ ] App Secret copied from Facebook Dashboard (not a placeholder)
- [ ] `.env.local` file updated locally
- [ ] Production environment variables updated on hosting provider
- [ ] Application redeployed to production
- [ ] GET endpoint test passes: `curl https://thrivewealthylife.com/api/webhooks/facebook-data-deletion`
- [ ] No spaces or extra characters in App Secret
- [ ] App Secret not committed to Git
- [ ] Resubmitted URL to Facebook Dashboard

---

## Contact Support

If you're still having issues after following all steps:

1. **Check logs**: Look for `[Facebook Data Deletion]` entries in server logs
2. **Test endpoint**: Make sure GET request works
3. **Verify App Secret**: Double-check it matches Facebook Dashboard exactly
4. **Facebook Support**: Use Facebook's Developer Support if error persists

---

**Your Setup:**
- Website: `https://thrivewealthylife.com`
- Endpoint: `/api/webhooks/facebook-data-deletion`
- Full URL: `https://thrivewealthylife.com/api/webhooks/facebook-data-deletion`

**Last Updated**: November 2025  
**Status**: ⚠️ Requires App Secret configuration

