
# Facebook Data Deletion Callback Setup Guide

## Overview

This guide explains how to configure Facebook's required Data Deletion Request callback for your app. This is mandatory for all apps that use Facebook Login to comply with Facebook Platform Policy.

## What is a Data Deletion Request?

When users:
- Remove your app from their Facebook account
- Delete their Facebook account
- Request data deletion through Facebook

Facebook will send a signed request to your callback URL to notify you to delete that user's data from your systems.

## Implementation

### 1. Endpoints Created

Two API endpoints have been implemented:

#### **Data Deletion Callback** (Primary)
- **URL**: `https://your-domain.com/api/webhooks/facebook-data-deletion`
- **Method**: POST
- **Purpose**: Receives and processes Facebook's data deletion requests

#### **Status Check Endpoint** (Secondary)
- **URL**: `https://your-domain.com/api/webhooks/facebook-data-deletion-status?id={confirmation_code}`
- **Method**: GET
- **Purpose**: Allows Facebook to verify deletion status

### 2. Database Table

A `data_deletion_requests` table has been created to track all deletion requests:

```sql
CREATE TABLE data_deletion_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  facebook_user_id TEXT NOT NULL,
  user_id UUID,
  confirmation_code TEXT UNIQUE NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  requested_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at TIMESTAMP WITH TIME ZONE
);
```

### 3. Environment Configuration

Add your Facebook App Secret to `.env.local`:

```env
FACEBOOK_APP_SECRET=your_facebook_app_secret_here
```

**Where to find your App Secret:**
1. Go to [Facebook Developers Console](https://developers.facebook.com/)
2. Select your app
3. Navigate to **Settings** > **Basic**
4. Copy the **App Secret** (you may need to click "Show")

⚠️ **Security Warning**: Never commit your App Secret to version control. Keep it in `.env.local` which is gitignored.

## Facebook App Dashboard Configuration

### Step 1: Access Data Deletion Settings

1. Go to [Facebook App Dashboard](https://developers.facebook.com/apps/)
2. Select your app
3. Navigate to **Settings** > **Basic**
4. Scroll down to **Data Deletion Request URL**

### Step 2: Configure the Callback URL

Enter your callback URL in the following format:

```
https://your-production-domain.com/api/webhooks/facebook-data-deletion
```

**Important Notes:**
- ✅ Must use HTTPS (HTTP is not allowed)
- ✅ Must be publicly accessible
- ✅ Cannot use localhost or development URLs
- ✅ Should be your production domain

**For Development/Testing:**
- Use a tunneling service like ngrok or deploy to a staging environment
- Facebook requires HTTPS for all callbacks, even in development mode

### Step 3: Save Changes

Click **Save Changes** at the bottom of the page.

## How It Works

### Request Flow

1. **User Action**: User removes your app or deletes their Facebook account
2. **Facebook Request**: Facebook sends a POST request to your callback URL with a `signed_request` parameter
3. **Verification**: Your endpoint verifies the signature using your App Secret
4. **Data Deletion**: Your endpoint deletes all user data from your database
5. **Response**: Your endpoint returns a confirmation URL and code
6. **Status Check**: Facebook can query the status URL to verify completion

### Request Format

Facebook sends a POST request with this body:

```json
{
  "signed_request": "encoded_signature.encoded_data"
}
```

The `signed_request` contains:
- User's Facebook ID
- Timestamp
- HMAC-SHA256 signature for verification

### Response Format

Your endpoint returns:

```json
{
  "url": "https://your-domain.com/api/webhooks/facebook-data-deletion-status?id=abc123",
  "confirmation_code": "abc123"
}
```

## Data Deletion Process

When a deletion request is received, the endpoint:

1. **Verifies** the signed request signature
2. **Identifies** the user by their Facebook user ID
3. **Deletes** data from all tables:
   - affirmation_favorites
   - affirmation_reviews
   - ai_coaching_sessions
   - backup_logs
   - cart_items
   - coupon_usage
   - daily_sessions
   - device_access_logs
   - documents
   - email_logs
   - gratitude_favorites
   - gratitude_journal
   - habit_completions
   - habits
   - lesson_progress
   - meditation_favorites
   - noem_webhooks
   - orders
   - pillar_progress
   - profiles
   - user_content
   - user_goals
   - vision_boards
   - webhook_logs
4. **Deletes** the user from Supabase Auth
5. **Logs** the deletion request for audit purposes
6. **Returns** confirmation code

## Testing

### Local Testing

Since Facebook requires HTTPS, you'll need to:

1. **Use ngrok or similar**:
   ```bash
   ngrok http 3000
   ```
   This gives you a public HTTPS URL like: `https://abc123.ngrok.io`

2. **Update Facebook App Dashboard**:
   Set Data Deletion URL to: `https://abc123.ngrok.io/api/webhooks/facebook-data-deletion`

3. **Set environment variables**:
   ```env
   FACEBOOK_APP_SECRET=your_app_secret
   NEXT_PUBLIC_SITE_URL=https://abc123.ngrok.io
   ```

### Manual Testing

You can manually test the endpoint by creating a signed request:

```javascript
// Example test script (Node.js)
const crypto = require('crypto');

const appSecret = 'your_app_secret';
const data = {
  user_id: 'test_facebook_user_id',
  algorithm: 'HMAC-SHA256',
  issued_at: Math.floor(Date.now() / 1000)
};

// Encode data
const payload = Buffer.from(JSON.stringify(data)).toString('base64')
  .replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');

// Create signature
const sig = crypto.createHmac('sha256', appSecret)
  .update(payload)
  .digest('base64')
  .replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');

const signedRequest = `${sig}.${payload}`;

// Send POST request
fetch('http://localhost:3000/api/webhooks/facebook-data-deletion', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ signed_request: signedRequest })
});
```

### Production Testing

After deploying to production:

1. Remove your app from a test Facebook account
2. Check your server logs for deletion requests
3. Verify the `data_deletion_requests` table in Supabase
4. Test the status URL returned in the response

## Monitoring

### Check Deletion Logs

Query the `data_deletion_requests` table:

```sql
SELECT * FROM data_deletion_requests 
ORDER BY requested_at DESC 
LIMIT 10;
```

### Server Logs

The endpoint logs all operations with the prefix `[Facebook Data Deletion]`:

```
[Facebook Data Deletion] Processing deletion request for Facebook user: 123456789
[Facebook Data Deletion] Found user: uuid-here (user@email.com)
[Facebook Data Deletion] Deleting data from affirmation_favorites
...
[Facebook Data Deletion] Successfully processed deletion for user: uuid-here
```

## Compliance

### Facebook Platform Policy Requirements

✅ **Endpoint must be HTTPS** - Implemented  
✅ **Must verify signed request** - Implemented with HMAC-SHA256  
✅ **Must delete user data** - All user data deleted from database  
✅ **Must return confirmation URL** - Status endpoint provided  
✅ **Must respond within reasonable time** - Immediate processing  

### GDPR Compliance

This implementation helps with GDPR compliance by:
- Providing users a way to request data deletion
- Deleting all personal data when requested
- Maintaining an audit trail of deletion requests
- Providing confirmation of deletion completion

## Security Features

1. **Signature Verification**: Uses HMAC-SHA256 to verify requests are from Facebook
2. **Timing-Safe Comparison**: Prevents timing attacks during signature verification
3. **Service Role Access**: Uses Supabase service role for secure data deletion
4. **Audit Trail**: All deletion requests are logged with timestamps
5. **Error Handling**: Graceful error handling with appropriate HTTP status codes

## Troubleshooting

### "Invalid signed request" Error

**Cause**: Signature verification failed  
**Solutions**:
- Verify `FACEBOOK_APP_SECRET` is correct
- Check that the App Secret matches the app sending requests
- Ensure the secret hasn't been regenerated

### "User not found" Response

**Cause**: User's Facebook ID not in database  
**Solutions**:
- This is normal for users who were never in your system
- The endpoint still returns success (as required by Facebook)
- Check if `provider_user_id` is being stored correctly during OAuth signup

### "Server configuration error"

**Cause**: Missing `FACEBOOK_APP_SECRET` environment variable  
**Solution**: Add the secret to `.env.local` and restart the server

### Status Endpoint Returns 404

**Cause**: Confirmation code not found  
**Solutions**:
- Check the `data_deletion_requests` table
- Verify the confirmation code in the URL
- Check if the request was processed successfully

## Additional Resources

- [Facebook Data Deletion Callback Documentation](https://developers.facebook.com/docs/development/create-an-app/app-dashboard/data-deletion-callback)
- [Facebook Platform Policy](https://developers.facebook.com/policy)
- [GDPR Compliance Guide](https://gdpr.eu/right-to-be-forgotten/)

## Support

For issues or questions:
1. Check server logs for detailed error messages
2. Review the `data_deletion_requests` table in Supabase
3. Test with the manual testing script above
4. Contact your development team with specific error messages

---

**Last Updated**: November 2025  
**Version**: 1.0
