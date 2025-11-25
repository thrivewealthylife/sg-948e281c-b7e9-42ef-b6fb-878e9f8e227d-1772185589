# Resend Email Integration Setup Guide

**📌 MIGRATION COMPLETE:** All Tarvent/Emailit references have been removed. See `EMAIL_MIGRATION_COMPLETE.md` for details.

---

## ✅ Current Status

Your Supabase authentication emails are now configured to use Resend. Here's what has been updated:

### Files Updated:
1. ✅ `.env.local` - Added Resend configuration
2. ✅ `src/services/authService.ts` - Removed duplicate welcome email
3. ✅ `supabase/functions/handle-new-user/index.ts` - Unified email flow via send-email function
4. ✅ `supabase/functions/send-email/index.ts` - Converted from Tarvent to Resend

### Email Flow Architecture:
```
User Registration
    ↓
Supabase Auth (Email Confirmation)
    ↓
Webhook: handle-new-user Edge Function
    ├─→ Create Profile Record
    ├─→ Sync to NinjaPipe CRM (optional)
    └─→ Call send-email Edge Function → Resend API
```

## 🔧 Required Setup Steps

### 1. Add Your Resend API Key

**In `.env.local`:**
```env
# Replace the placeholder with your actual Resend API key
RESEND_API_KEY=re_YOUR_ACTUAL_RESEND_API_KEY_HERE
```

**Where to get your Resend API key:**
1. Go to https://resend.com/api-keys
2. Click "Create API Key"
3. Copy the key (starts with `re_`)
4. Paste it in `.env.local`

### 2. Configure Supabase Edge Function Secrets

The `send-email` Edge Function needs access to your Resend API key. Add it as a secret:

```bash
# Using Supabase CLI
supabase secrets set RESEND_API_KEY=re_your_actual_api_key_here

# Optional: Also set these for better email configuration
supabase secrets set EMAIL_FROM="Thrive Wealthy Life <noreply@thrivewealthylife.com>"
supabase secrets set EMAIL_REPLY_TO="support@thrivewealthylife.com"
supabase secrets set APP_URL="https://app.thrivewealthylife.com"
```

**Or via Supabase Dashboard:**
1. Go to your Supabase project dashboard
2. Navigate to **Edge Functions** → **Your Function** → **Settings**
3. Add secrets:
   - `RESEND_API_KEY`: Your Resend API key
   - `EMAIL_FROM`: "Thrive Wealthy Life <noreply@thrivewealthylife.com>"
   - `EMAIL_REPLY_TO`: "support@thrivewealthylife.com"
   - `APP_URL`: "https://app.thrivewealthylife.com"

### 3. Deploy Updated Edge Functions

Deploy the updated `send-email` and `handle-new-user` functions:

```bash
# Deploy send-email function
supabase functions deploy send-email

# Deploy handle-new-user function
supabase functions deploy handle-new-user
```

### 4. Configure Supabase Auth Email Templates

**CRITICAL:** Supabase Auth emails (confirmation, password reset, magic link) are separate from your application emails. You have two options:

#### Option A: Use Resend SMTP (Recommended)
1. Go to Supabase Dashboard → **Authentication** → **Email Templates**
2. Click **SMTP Settings**
3. Configure with Resend SMTP:
   - Host: `smtp.resend.com`
   - Port: `587` or `465`
   - Username: `resend`
   - Password: Your Resend API key (starts with `re_`)
   - Sender Email: `noreply@thrivewealthylife.com`
   - Sender Name: `Thrive Wealthy Life`

#### Option B: Use Supabase's Default Email (Not Recommended)
- Supabase will use their default email service
- Not recommended for production as emails may go to spam

### 5. Verify Domain in Resend

To send emails from `@thrivewealthylife.com`, you need to verify your domain:

1. Go to https://resend.com/domains
2. Click "Add Domain"
3. Enter: `thrivewealthylife.com`
4. Add the DNS records provided by Resend to your domain registrar
5. Wait for verification (usually a few minutes)

**DNS Records to Add:**
```
Type: TXT
Host: @
Value: [Provided by Resend]

Type: CNAME
Host: resend._domainkey
Value: [Provided by Resend]
```

### 6. Add Vercel Environment Variables

Add the Resend API key to Vercel so the client-side email service works:

```bash
# Using Vercel CLI
vercel env add RESEND_API_KEY production
vercel env add EMAIL_PROVIDER production
vercel env add EMAIL_FROM production
vercel env add EMAIL_REPLY_TO production

# Then redeploy
vercel --prod
```

**Or via Vercel Dashboard:**
1. Go to your project settings
2. Navigate to **Environment Variables**
3. Add:
   - `RESEND_API_KEY`: Your Resend API key
   - `EMAIL_PROVIDER`: `resend`
   - `EMAIL_FROM`: `Thrive Wealthy Life <noreply@thrivewealthylife.com>`
   - `EMAIL_REPLY_TO`: `support@thrivewealthylife.com`

## 🧪 Testing the Setup

### Test Welcome Email:
1. Create a new test user account
2. Check your logs for `[handle-new-user] Welcome email sent successfully`
3. Verify the email was received in the test user's inbox

### Test via API:
```bash
# Test the send-email Edge Function directly
curl -X POST https://your-project.supabase.co/functions/v1/send-email \
  -H "Authorization: Bearer YOUR_ANON_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "type": "welcome",
    "to": "test@example.com",
    "data": {
      "firstName": "Test User"
    }
  }'
```

## 🔍 Verification Checklist

- [ ] Resend API key added to `.env.local`
- [ ] Resend API key added to Supabase Edge Function secrets
- [ ] Domain verified in Resend dashboard
- [ ] Edge functions deployed (`send-email`, `handle-new-user`)
- [ ] Supabase Auth SMTP configured to use Resend
- [ ] Vercel environment variables updated
- [ ] Test email sent successfully
- [ ] Welcome email received after new user registration

## ⚠️ Important Notes

### Email Delivery:
- Emails are sent asynchronously (non-blocking)
- Failed emails won't block user registration
- Check Edge Function logs for email delivery status

### Duplicate Prevention:
- ✅ `handle-new-user` checks for existing profiles
- ✅ `authService.ts` no longer triggers welcome emails on sign-in
- ✅ Rate limiting in `/api/email/welcome.ts` (1 per hour per user)

### Error Handling:
- Email failures are logged but don't stop registration
- Users can still access the app even if welcome email fails
- Monitor Resend dashboard for delivery reports

## 📊 Monitoring

**Resend Dashboard:**
- View sent emails: https://resend.com/emails
- Check delivery status
- Monitor bounce rates
- Review spam complaints

**Supabase Logs:**
- Edge Function logs: Dashboard → Edge Functions → Logs
- Look for `[handle-new-user]` and `[Send Email]` prefixes

## 🔄 Migration from Tarvent

Your old Tarvent configuration is still in `.env.local` but is no longer used. You can optionally:

1. Remove Tarvent credentials from `.env.local`:
```env
# OLD - Can be removed
TARVENT_API_KEY=...
TARVENT_BASE_URL=...
TARVENT_API_URL=...
```

2. Or keep them as backup in case you need to revert

## 🆘 Troubleshooting

### Emails Not Being Sent:
1. Check Resend API key is correct
2. Verify domain is verified in Resend
3. Check Edge Function logs for errors
4. Ensure `RESEND_API_KEY` secret is set in Supabase

### Emails Going to Spam:
1. Verify your domain in Resend
2. Add SPF and DKIM records
3. Start with low volume and gradually increase
4. Use a professional "From" address

### Duplicate Welcome Emails:
- Should not happen anymore with the current setup
- Check Edge Function logs to confirm only one email is sent
- Verify `authService.ts` is not triggering welcome emails

## 📚 Additional Resources

- [Resend Documentation](https://resend.com/docs)
- [Supabase Auth Webhooks](https://supabase.com/docs/guides/auth/auth-hooks)
- [Supabase Edge Functions](https://supabase.com/docs/guides/functions)

---

**Last Updated:** 2025-11-25
**Status:** ✅ Configuration Complete - Awaiting API Key Setup
