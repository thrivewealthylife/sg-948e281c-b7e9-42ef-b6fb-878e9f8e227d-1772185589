# Facebook Login Setup Guide

## Quick Setup: URL to Provide to Facebook

### Data Deletion Request Callback URL

Copy this URL and paste it into your Facebook App Dashboard:

```
https://thrivewealthylife.com/api/webhooks/facebook-data-deletion
```

**Or if using Vercel preview:**
```
https://your-vercel-url.vercel.app/api/webhooks/facebook-data-deletion
```

---

## Complete Facebook Login Configuration

### Step 1: Get Your Facebook App Credentials

1. Go to [Facebook Developers Console](https://developers.facebook.com/)
2. Create a new app or select your existing app
3. Navigate to **Settings** > **Basic**
4. Copy these values:
   - **App ID**
   - **App Secret**

### Step 2: Configure Facebook Login Product

1. In your Facebook App Dashboard, click **Add Product**
2. Find **Facebook Login** and click **Set Up**
3. Choose **Web** as your platform
4. Enter your site URL: `https://thrivewealthylife.com`

### Step 3: Configure OAuth Settings

1. Go to **Facebook Login** > **Settings** in the left sidebar
2. Add these **Valid OAuth Redirect URIs**:

```
https://thrivewealthylife.com/auth/callback
https://bjqjdfaetybgbqmhzdqw.supabase.co/auth/v1/callback
```

**For development/testing, also add:**
```
http://localhost:3000/auth/callback
https://your-vercel-preview.vercel.app/auth/callback
```

3. **Client OAuth Settings:**
   - ✅ Enable "Use Strict Mode for Redirect URIs"
   - ✅ Enable "Client OAuth Login"
   - ✅ Enable "Web OAuth Login"
   - ✅ Enable "Force Web OAuth Reauthentication"

### Step 4: Configure Data Deletion Callback

1. Scroll down to **Data Deletion Request URL**
2. Enter:
```
https://thrivewealthylife.com/api/webhooks/facebook-data-deletion
```

3. Click **Save Changes**

### Step 5: Add Facebook Credentials to Environment Variables

Update your `.env.local` file:

```env
# Facebook OAuth Configuration
FACEBOOK_APP_ID=your_facebook_app_id_here
FACEBOOK_APP_SECRET=your_facebook_app_secret_here

# Already added for data deletion:
# FACEBOOK_APP_SECRET is used for verifying deletion requests
```

### Step 6: Configure Supabase Auth

1. Go to your [Supabase Dashboard](https://supabase.com/dashboard)
2. Select your project: **bjqjdfaetybgbqmhzdqw**
3. Navigate to **Authentication** > **Providers**
4. Find **Facebook** and click to configure
5. Enter:
   - **Facebook Client ID**: Your Facebook App ID
   - **Facebook Client Secret**: Your Facebook App Secret
6. **Enable** the Facebook provider
7. Click **Save**

### Step 7: Update Your Login Page

Your login page (`src/pages/login.tsx`) already has Facebook login implemented via Supabase. The button should work automatically once you complete the above steps.

The existing code handles the OAuth flow:

```typescript
const { error } = await supabase.auth.signInWithOAuth({
  provider: "facebook",
  options: {
    redirectTo: `${window.location.origin}/auth/callback`,
  },
});
```

---

## Testing Facebook Login

### Development Testing

1. **Start your local server:**
   ```bash
   npm run dev
   ```

2. **Use ngrok for HTTPS testing** (Facebook requires HTTPS):
   ```bash
   ngrok http 3000
   ```

3. **Update Facebook App Settings** with ngrok URL:
   - Valid OAuth Redirect URIs: `https://your-ngrok-url.ngrok.io/auth/callback`
   - Data Deletion URL: `https://your-ngrok-url.ngrok.io/api/webhooks/facebook-data-deletion`

4. **Test the login flow:**
   - Go to your login page
   - Click "Continue with Facebook"
   - Authorize the app
   - Should redirect back and create user profile

### Production Testing

1. **Deploy to production**
2. **Verify URLs in Facebook App Dashboard**:
   - OAuth Redirect: `https://thrivewealthylife.com/auth/callback`
   - Data Deletion: `https://thrivewealthylife.com/api/webhooks/facebook-data-deletion`
3. **Test login with a real Facebook account**
4. **Verify user profile is created in Supabase**

---

## App Review Requirements

Before going live with Facebook Login, you may need to submit your app for review:

### Required Permissions

Your app needs these permissions (already standard with Facebook Login):
- **public_profile** - Get basic profile information
- **email** - Get user's email address

### App Review Process

1. In Facebook App Dashboard, go to **App Review** > **Permissions and Features**
2. Request **public_profile** and **email** permissions
3. Provide:
   - **App Screenshots**: Show login flow
   - **Use Case**: Explain how you use Facebook Login
   - **Privacy Policy URL**: `https://thrivewealthylife.com/privacy`
   - **Terms of Service URL**: `https://thrivewealthylife.com/terms`

### Business Verification (if required)

For some app types, Facebook requires business verification:
1. Go to **Settings** > **Business Verification**
2. Upload required documents
3. Wait for approval (usually 1-3 business days)

---

## Supabase Profile Mapping

When a user logs in with Facebook, Supabase automatically creates a user in the `auth.users` table. Your app should handle profile creation:

### Automatic Profile Creation

The `handle-new-user` Edge Function automatically creates profiles:

```typescript
// Triggered on user signup
// Creates entry in profiles table with:
{
  id: user.id,
  email: user.email,
  full_name: user.user_metadata.full_name,
  avatar_url: user.user_metadata.avatar_url,
  provider: "facebook",
  provider_user_id: user.user_metadata.provider_id
}
```

### Manual Profile Check

If needed, add this to your login callback:

```typescript
// src/pages/auth/callback.tsx
const { data: profile } = await supabase
  .from("profiles")
  .select("*")
  .eq("id", user.id)
  .single();

if (!profile) {
  // Create profile if doesn't exist
  await supabase.from("profiles").insert({
    id: user.id,
    email: user.email,
    full_name: user.user_metadata.full_name,
    avatar_url: user.user_metadata.avatar_url,
    provider: "facebook",
    provider_user_id: user.user_metadata.provider_id
  });
}
```

---

## URLs Summary (Copy-Paste Ready)

### For Facebook App Dashboard

**Valid OAuth Redirect URIs:**
```
https://thrivewealthylife.com/auth/callback
https://bjqjdfaetybgbqmhzdqw.supabase.co/auth/v1/callback
```

**Data Deletion Request URL:**
```
https://thrivewealthylife.com/api/webhooks/facebook-data-deletion
```

**App Domains:**
```
thrivewealthylife.com
```

**Privacy Policy URL:**
```
https://thrivewealthylife.com/privacy
```

**Terms of Service URL:**
```
https://thrivewealthylife.com/terms
```

---

## Troubleshooting

### "URL Blocked: This redirect failed because the redirect URI is not whitelisted"

**Solution**: Add the exact redirect URI to Facebook's Valid OAuth Redirect URIs list.

### **"Data Deletion URL is invalid or can't be reached"**

This is the most common issue. Here's how to fix it:

**Причина 1: URL not publicly accessible**
- ✅ Make sure your site is deployed and publicly accessible
- ✅ Test the URL yourself: `https://thrivewealthylife.com/api/webhooks/facebook-data-deletion`
- ✅ It should return: `{"status":"ok","message":"...endpoint is active..."}`

**Причина 2: Using localhost or development URL**
- ❌ Facebook rejects: `http://localhost:3000/...`
- ❌ Facebook rejects: `http://...` (must be HTTPS)
- ✅ For testing, use ngrok: `https://abc123.ngrok.io/api/webhooks/facebook-data-deletion`
- ✅ For production, use: `https://thrivewealthylife.com/api/webhooks/facebook-data-deletion`

**Причина 3: Endpoint not responding**
- Test your endpoint with curl:
  ```bash
  curl -X GET https://thrivewealthylife.com/api/webhooks/facebook-data-deletion
  ```
- Should return:
  ```json
  {"status":"ok","message":"Facebook Data Deletion Callback endpoint is active and ready to receive deletion requests."}
  ```

**Причина 4: Firewall or rate limiting blocking Facebook's IPs**
- Check your hosting provider's firewall settings
- Whitelist Facebook's IP ranges if needed
- Check Vercel logs for blocked requests

**Quick Fix:**
1. Deploy your latest code to production
2. Test the URL in your browser - should show status OK
3. Wait 5 minutes for deployment to propagate
4. Try adding the URL to Facebook again

### "Can't Load URL: The domain of this URL isn't included in the app's domains"

**Solution**: 
1. Go to **Settings** > **Basic**
2. Add your domain to **App Domains**
3. Fill in **Privacy Policy URL** and **Terms of Service URL**

### Login works but no profile created

**Solution**: Check if the `handle-new-user` Edge Function is deployed:
```bash
supabase functions list
```

If not deployed, the profile creation might not be automatic. Add manual profile creation in the callback.

### "App Not Set Up: This app is still in development mode"

**Solution**: 
1. Go to **Settings** > **Basic**
2. Toggle **App Mode** from Development to Live
3. Complete App Review if required

---

## Security Checklist

✅ **App Secret is in `.env.local`** - Never commit to git  
✅ **HTTPS only in production** - No HTTP URLs  
✅ **Redirect URIs are exact matches** - Including trailing slashes  
✅ **Data Deletion endpoint is functional** - Test before going live  
✅ **Privacy Policy and Terms are published** - Required by Facebook  
✅ **OAuth settings match Supabase configuration** - Same redirect URIs  

---

## Additional Resources

- [Facebook Login Documentation](https://developers.facebook.com/docs/facebook-login/web)
- [Supabase Auth with Facebook](https://supabase.com/docs/guides/auth/social-login/auth-facebook)
- [Facebook App Review Process](https://developers.facebook.com/docs/app-review)
- [Data Deletion Callback Requirements](https://developers.facebook.com/docs/development/create-an-app/app-dashboard/data-deletion-callback)

---

**Your Production URLs:**
- Website: `https://thrivewealthylife.com`
- Supabase Project: `bjqjdfaetybgbqmhzdqw`
- Auth Callback: `https://thrivewealthylife.com/auth/callback`
- Data Deletion: `https://thrivewealthylife.com/api/webhooks/facebook-data-deletion`

**Last Updated**: November 2025  
**Version**: 1.0
