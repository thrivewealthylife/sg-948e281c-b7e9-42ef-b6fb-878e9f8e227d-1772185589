# 🚀 Production Deployment Guide - Thrive Wealthy Life

Complete checklist for deploying your app to production.

---

## 📋 **PRE-DEPLOYMENT CHECKLIST**

### **1. Environment Variables Setup** ✅

**Vercel Environment Variables:**
Go to: Vercel Dashboard → Your Project → Settings → Environment Variables

Copy these from `.env.local` (set for **Production** environment):

```bash
# Required - Copy from .env.local
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
NEXT_PUBLIC_SITE_URL=https://app.thrivewealthylife.com

# Stripe (LIVE keys only in production)
STRIPE_SECRET_KEY=
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=
STRIPE_WEBHOOK_SECRET=

# Email Service
EMAIL_PROVIDER=resend
RESEND_API_KEY=
EMAIL_FROM=Thrive Wealthy Life <maf@thrivewealthylife.com>
EMAIL_REPLY_TO=maf@app.thrivewealthylife.com

# AI Services
OPENAI_API_KEY=
NEXT_PUBLIC_OPENAI_MODEL=gpt-4-turbo-preview
NEXT_PUBLIC_AI_PROVIDER=openai
ELEVENLABS_API_KEY=
ELEVENLABS_ALLOWED_VOICE_IDS_EN_MALE=
ELEVENLABS_ALLOWED_VOICE_IDS_EN_FEMALE=
ELEVENLABS_ALLOWED_VOICE_IDS_FR_MALE=
ELEVENLABS_ALLOWED_VOICE_IDS_FR_FEMALE=

# CRM Integration
CRM_COMMUNICATION_PROVIDER=ninjapipe
NINJAPIPE_API_KEY=
NINJAPIPE_BASE_URL=https://www.ninjapipe.app/api
NINJAPIPE_PIPELINE_ID=

# Admin Access
MASTER_ADMIN_EMAIL=
MASTER_ADMIN_PASSWORD=
NEXT_PUBLIC_MASTER_ADMIN_EMAIL=

# Optional: Facebook OAuth
FACEBOOK_APP_SECRET=

# Optional: Email Testing (use strong secret!)
EMAIL_TEST_SECRET=
```

**IMPORTANT:** Never use test/development keys in production!

---

### **2. Stripe Webhook Configuration** ⚠️

**Step 1: Create Production Webhook**
1. Go to: https://dashboard.stripe.com/webhooks
2. Click "+ Add endpoint"
3. Endpoint URL: `https://app.thrivewealthylife.com/api/billing/webhook`
4. Events to listen for:
   - ✅ `checkout.session.completed`
   - ✅ `customer.subscription.created`
   - ✅ `customer.subscription.updated`
   - ✅ `customer.subscription.deleted`
   - ✅ `invoice.paid`
   - ✅ `invoice.payment_failed`

**Step 2: Get Webhook Secret**
- After creating webhook, click "Reveal" next to "Signing secret"
- Copy the secret (starts with `whsec_`)
- Add to Vercel environment variables as `STRIPE_WEBHOOK_SECRET`

**Step 3: Test Webhook**
```bash
# Use Stripe CLI to test (optional)
stripe listen --forward-to https://app.thrivewealthylife.com/api/billing/webhook
```

---

### **3. Email Configuration** 📧

**Verify Resend Domain:**
1. Go to: https://resend.com/domains
2. Add domain: `thrivewealthylife.com`
3. Add DNS records (provided by Resend)
4. Wait for verification (usually 5-10 minutes)

**Test Email Flow:**
```bash
# Send test email (development only)
curl -X POST http://localhost:3000/api/email/test \
  -H "Content-Type: application/json" \
  -d '{
    "type": "welcome",
    "to": "your-test-email@example.com"
  }'
```

**Production Email Testing:**
- Use `EMAIL_TEST_SECRET` environment variable
- Send test emails via API with authentication header

---

### **4. Supabase Production Setup** 🔐

**Row Level Security (RLS) Check:**
```sql
-- Verify all tables have RLS enabled
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' 
AND rowsecurity = false;

-- Should return no results! All tables must have RLS enabled.
```

**Storage Bucket Configuration:**
1. Go to: Supabase Dashboard → Storage
2. Verify `content-media` bucket exists
3. Set bucket to **Public** (for user-uploaded content)
4. Configure policies:
```sql
-- Allow authenticated users to upload
CREATE POLICY "Authenticated users can upload"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'content-media');

-- Allow public read access
CREATE POLICY "Public can view content"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'content-media');
```

---

### **5. Database Migrations** 📊

**Run Final Migration Check:**
```bash
# Check migration status
npx supabase db remote commit

# Apply any pending migrations
npx supabase db push
```

**Backup Production Database:**
```bash
# Create backup before deployment
pg_dump -h nqrvzoprqfoowqxkxynr.supabase.co \
  -U postgres \
  -d postgres \
  -f backup-$(date +%Y%m%d).sql
```

---

### **6. Content Preparation** 📚

**Minimum Content Required:**
- [ ] 10+ meditations uploaded
- [ ] 5+ affirmations uploaded
- [ ] 5+ gratitude prompts uploaded
- [ ] 5+ visualizations uploaded
- [ ] At least 1 complete transformation journey
- [ ] Pillar course content (minimum 1 week per pillar)

**Upload Content:**
- Go to: Admin → Content Workspace
- Upload meditation audio files
- Add cover images (1200x800+ recommended)
- Set categories and metadata

---

### **7. Legal Pages** ⚚️

**Update Legal Templates:**
- [ ] Privacy Policy customized
- [ ] Terms of Service finalized
- [ ] Cookie Policy added
- [ ] Refund Policy defined

**Quick Fix (Use Termly.io):**
1. Go to: https://termly.io
2. Generate policies for your app
3. Copy generated HTML
4. Update pages: `/privacy`, `/terms`, `/cookies`

---

### **8. Performance Optimization** ⚡

**Run Lighthouse Audit:**
```bash
# Install Lighthouse CLI
npm install -g lighthouse

# Run audit on production URL
lighthouse https://app.thrivewealthylife.com --view
```

**Target Scores:**
- Performance: 90+
- Accessibility: 95+
- Best Practices: 95+
- SEO: 90+

---

## 🚀 **DEPLOYMENT STEPS**

### **Step 1: Deploy to Vercel**

```bash
# Install Vercel CLI
npm install -g vercel

# Login to Vercel
vercel login

# Deploy to production
vercel --prod
```

**Or use GitHub integration:**
1. Push code to GitHub main branch
2. Vercel auto-deploys
3. Verify deployment in Vercel dashboard

---

### **Step 2: Post-Deployment Verification**

**Critical Flows to Test:**

1. **User Registration Flow:**
   - [ ] Sign up with email
   - [ ] Receive welcome email
   - [ ] Email verification works
   - [ ] Profile created in database

2. **Authentication Flow:**
   - [ ] Login with email/password
   - [ ] Login with Google OAuth
   - [ ] Logout works
   - [ ] Session persists across pages

3. **Subscription Flow:**
   - [ ] View pricing page
   - [ ] Click subscribe
   - [ ] Stripe checkout loads
   - [ ] Complete test payment
   - [ ] User plan updated in database
   - [ ] Receive confirmation email
   - [ ] Access premium content

4. **Content Access:**
   - [ ] Free users see limited content
   - [ ] Premium users see all content
   - [ ] Meditation player works
   - [ ] Audio playback functions
   - [ ] Favorites save correctly

5. **Email Flow:**
   - [ ] Welcome email received
   - [ ] Subscription confirmation email
   - [ ] Password reset email
   - [ ] Payment receipt email

---

### **Step 3: Monitoring Setup** 📊

**Recommended Services:**

1. **Error Tracking - Sentry (Free tier available)**
```bash
npm install @sentry/nextjs

# Initialize
npx @sentry/wizard -i nextjs
```

2. **Analytics - Google Analytics**
- Create GA4 property
- Add tracking code to `_app.tsx`

3. **Uptime Monitoring - UptimeRobot (Free)**
- Monitor: `https://app.thrivewealthylife.com`
- Alert on downtime

---

## ⚠️ **COMMON DEPLOYMENT ISSUES**

### **Issue 1: Stripe Webhook Not Working**
**Symptoms:** Subscriptions not activating after payment

**Fix:**
1. Check webhook endpoint URL is correct
2. Verify `STRIPE_WEBHOOK_SECRET` matches Stripe dashboard
3. Check Stripe webhook delivery logs
4. Test with Stripe CLI: `stripe trigger checkout.session.completed`

---

### **Issue 2: Emails Not Sending**
**Symptoms:** Welcome emails not received

**Fix:**
1. Verify Resend domain is verified (green checkmark)
2. Check `RESEND_API_KEY` is correct
3. Test email endpoint: `/api/email/test`
4. Check Resend logs: https://resend.com/logs
5. Verify `EMAIL_FROM` domain matches verified domain

---

### **Issue 3: Supabase Connection Errors**
**Symptoms:** Database queries failing

**Fix:**
1. Verify `NEXT_PUBLIC_SUPABASE_URL` is correct
2. Check `SUPABASE_SERVICE_ROLE_KEY` (not anon key!)
3. Verify RLS policies allow access
4. Check Supabase logs in dashboard

---

### **Issue 4: OAuth Login Fails**
**Symptoms:** Google login redirects to error page

**Fix:**
1. Add production URL to Supabase Auth settings:
   - Go to: Supabase → Authentication → URL Configuration
   - Add: `https://app.thrivewealthylife.com` to Redirect URLs
2. Update Google OAuth consent screen with production URL
3. Verify callback URL: `https://app.thrivewealthylife.com/auth/callback`

---

## 📧 **TESTING EMAILS IN PRODUCTION**

**Secure Testing Endpoint:**

```bash
# Set EMAIL_TEST_SECRET in Vercel environment variables
EMAIL_TEST_SECRET=your-super-secure-secret-change-this

# Test welcome email
curl -X POST https://app.thrivewealthylife.com/api/email/test \
  -H "Content-Type: application/json" \
  -H "x-test-secret: your-super-secure-secret-change-this" \
  -d '{
    "type": "welcome",
    "to": "your-email@example.com",
    "params": { "name": "Test User" }
  }'

# Test subscription email
curl -X POST https://app.thrivewealthylife.com/api/email/test \
  -H "Content-Type: application/json" \
  -H "x-test-secret: your-super-secure-secret-change-this" \
  -d '{
    "type": "subscription",
    "to": "your-email@example.com",
    "params": { "planName": "Premium Monthly" }
  }'
```

---

## ✅ **FINAL LAUNCH CHECKLIST**

Before announcing launch:

- [ ] All environment variables set in Vercel
- [ ] Stripe webhooks configured and tested
- [ ] Email domain verified in Resend
- [ ] Test user registration flow end-to-end
- [ ] Test payment flow with real card (then refund)
- [ ] Verify all emails are received
- [ ] Content uploaded (minimum 10 items per type)
- [ ] Legal pages reviewed and updated
- [ ] Performance audit completed (Lighthouse 90+)
- [ ] Error monitoring setup (Sentry)
- [ ] Analytics tracking configured
- [ ] Uptime monitoring active
- [ ] Database backup created
- [ ] Mobile testing on real devices
- [ ] Cross-browser testing (Chrome, Safari, Firefox)
- [ ] SSL certificate active (automatic with Vercel)
- [ ] Social media accounts ready
- [ ] Support email monitored

---

## 🎉 **POST-LAUNCH**

**First 24 Hours:**
- Monitor error logs constantly
- Watch for failed payments
- Check email delivery rates
- Respond to user feedback quickly

**First Week:**
- Daily analytics review
- Address critical bugs immediately
- Gather user feedback
- Plan first update

**First Month:**
- Weekly content additions
- Feature improvements based on feedback
- SEO optimization
- Marketing campaign launch

---

## 📞 **SUPPORT CONTACTS**

**If Something Goes Wrong:**

- **Vercel:** https://vercel.com/support
- **Supabase:** https://supabase.com/dashboard/support
- **Stripe:** https://support.stripe.com
- **Resend:** support@resend.com

**Emergency Rollback:**
```bash
# Revert to previous deployment in Vercel
vercel rollback
```

---

## 🎯 **YOU'RE READY TO LAUNCH!**

Your app is production-ready. Follow this guide step-by-step, and you'll have a smooth deployment.

**Remember:** 
- Test everything twice in production
- Monitor closely for the first 24 hours
- Keep backups of everything
- Don't panic - every issue has a solution!

Good luck with your launch! 🚀✨