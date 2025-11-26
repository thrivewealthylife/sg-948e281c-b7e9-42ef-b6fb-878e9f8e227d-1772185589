# Facebook Data Deletion URL Validation Test

## Quick Test Steps

### 1. Test in Browser
Open this URL in your browser:
```
https://thrivewealthylife.com/api/webhooks/facebook-data-deletion
```

**Expected Response:**
```json
{
  "status": "ok",
  "message": "Facebook Data Deletion Callback endpoint is active and ready to receive deletion requests."
}
```

### 2. Test with cURL
```bash
curl -X GET https://thrivewealthylife.com/api/webhooks/facebook-data-deletion
```

**Expected Response:**
```json
{"status":"ok","message":"Facebook Data Deletion Callback endpoint is active and ready to receive deletion requests."}
```

### 3. Test with Postman
- **Method**: GET
- **URL**: `https://thrivewealthylife.com/api/webhooks/facebook-data-deletion`
- **Expected Status**: 200 OK
- **Expected Body**: JSON with status "ok"

---

## Why Facebook Rejects URLs

### ❌ Common Rejection Reasons

1. **Not HTTPS**
   - Wrong: `http://thrivewealthylife.com/...`
   - Right: `https://thrivewealthylife.com/...`

2. **Returns error or doesn't respond**
   - Must return 200 OK status
   - Must return valid JSON response
   - Must respond within 5 seconds

3. **Using localhost**
   - Wrong: `http://localhost:3000/...`
   - Wrong: `http://127.0.0.1:3000/...`
   - Right: Use ngrok or deployed URL

4. **Not deployed yet**
   - Endpoint must be live and accessible
   - Test it yourself before submitting to Facebook

5. **Server errors (500)**
   - Check server logs for errors
   - Ensure all environment variables are set
   - Test locally first

---

## Deployment Checklist

Before submitting URL to Facebook:

- [ ] Code is deployed to production
- [ ] Endpoint responds to GET requests
- [ ] Endpoint returns valid JSON
- [ ] Status code is 200
- [ ] HTTPS is working (not HTTP)
- [ ] URL is publicly accessible (not behind VPN/firewall)
- [ ] Environment variables are set on production server
- [ ] No server errors in logs

---

## Testing Locally with ngrok

If you need to test before production deployment:

### 1. Install ngrok
```bash
npm install -g ngrok
# or
brew install ngrok
```

### 2. Start your Next.js server
```bash
npm run dev
```

### 3. Start ngrok tunnel
```bash
ngrok http 3000
```

### 4. Copy the HTTPS URL
You'll see something like:
```
Forwarding   https://abc123def456.ngrok.io -> http://localhost:3000
```

### 5. Test the ngrok URL
```bash
curl -X GET https://abc123def456.ngrok.io/api/webhooks/facebook-data-deletion
```

### 6. Add to Facebook
Use this URL in Facebook App Dashboard:
```
https://abc123def456.ngrok.io/api/webhooks/facebook-data-deletion
```

**Important**: ngrok URLs change each time you restart ngrok. For permanent testing, get a paid ngrok account with custom domains, or use a staging environment.

---

## Production Deployment

### Vercel Deployment

If using Vercel:

1. **Deploy your code:**
   ```bash
   git push origin main
   ```

2. **Wait for deployment** (usually 1-2 minutes)

3. **Verify deployment:**
   ```bash
   curl -X GET https://thrivewealthylife.com/api/webhooks/facebook-data-deletion
   ```

4. **Check environment variables** in Vercel Dashboard:
   - `FACEBOOK_APP_SECRET`
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `NEXT_PUBLIC_SITE_URL`

### Other Hosting Providers

1. Deploy using your provider's method
2. Ensure environment variables are set
3. Test the endpoint
4. Add URL to Facebook

---

## Validation Workflow

Facebook's validation process:

1. **You submit URL** in App Dashboard
2. **Facebook sends GET request** to your URL
3. **Your endpoint responds** with status "ok"
4. **Facebook validates**:
   - Status code is 200
   - Response is valid JSON
   - Endpoint is reachable via HTTPS
5. **Facebook accepts or rejects**

---

## Success Indicators

✅ **URL is accepted when:**
- Green checkmark appears in Facebook Dashboard
- "Data Deletion Request URL" shows your URL
- No error messages displayed

❌ **URL is rejected when:**
- Error: "URL is invalid or can't be reached"
- Error: "Must be a valid URL"
- Error: "The URL isn't publicly accessible"
- Red X or error icon appears

---

## Support Commands

### Check if endpoint is live
```bash
curl -I https://thrivewealthylife.com/api/webhooks/facebook-data-deletion
```

### Check response body
```bash
curl -X GET https://thrivewealthylife.com/api/webhooks/facebook-data-deletion
```

### Check with verbose output
```bash
curl -v https://thrivewealthylife.com/api/webhooks/facebook-data-deletion
```

### Test from different location
```bash
# Using an online curl service
# Visit: https://reqbin.com/curl
# Paste: curl https://thrivewealthylife.com/api/webhooks/facebook-data-deletion
```

---

## Facebook Dashboard Location

1. Go to: https://developers.facebook.com/apps/
2. Select your app
3. Click **Settings** → **Basic**
4. Scroll to **Data Deletion Request URL**
5. Paste: `https://thrivewealthylife.com/api/webhooks/facebook-data-deletion`
6. Click **Save Changes**

---

## Still Having Issues?

### Check Deployment Logs
- Vercel: https://vercel.com/dashboard
- Check for deployment errors
- Verify environment variables

### Check Server Logs
```bash
# If using Vercel
vercel logs

# Check for errors when Facebook hits your endpoint
```

### Contact Support
If the endpoint is working (returns 200 OK) but Facebook still rejects it:
1. Screenshot the Facebook error
2. Share the cURL test results
3. Check Facebook's Developer Support forums
4. Verify your app isn't in violation of Facebook policies

---

## Alternative Testing Services

Test your URL accessibility from multiple locations:

- **Down For Everyone**: https://downforeveryoneorjustme.com/
- **HTTP Status Checker**: https://httpstatus.io/
- **SSL Checker**: https://www.sslshopper.com/ssl-checker.html
- **reqbin cURL**: https://reqbin.com/curl

---

**Your Production URL:**
```
https://thrivewealthylife.com/api/webhooks/facebook-data-deletion
```

**Expected Response:**
```json
{
  "status": "ok",
  "message": "Facebook Data Deletion Callback endpoint is active and ready to receive deletion requests."
}
```

**Last Updated**: November 2025
