# 📧 Email System Testing Guide

Complete guide to test all email flows before production launch.

---

## ✅ **EMAIL SYSTEM STATUS: READY**

Your email system is now fully configured with:
- ✅ Resend API integration
- ✅ Beautiful branded email templates
- ✅ All transactional emails (welcome, password reset, subscription, payment, order)
- ✅ Testing endpoint for development
- ✅ Idempotency keys to prevent duplicate sends
- ✅ Automatic fallback handling

---

## 🧪 **TEST ALL EMAILS (Development)**

### **Setup: Start Development Server**
```bash
npm run dev
```

### **Test 1: Welcome Email** 🎉
```bash
curl -X POST http://localhost:3000/api/email/test \
  -H "Content-Type: application/json" \
  -d '{
    "type": "welcome",
    "to": "your-email@example.com",
    "params": {
      "name": "John Doe"
    }
  }'
```

**Expected Result:**
- Subject: "🎉 Welcome to Thrive Wealthy Life - Your Journey Begins!"
- Contains: Welcome message, feature list, CTA button
- Branding: Professional blue theme with TWL logo

---

### **Test 2: Password Reset Email** 🔐
```bash
curl -X POST http://localhost:3000/api/email/test \
  -H "Content-Type: application/json" \
  -d '{
    "type": "password-reset",
    "to": "your-email@example.com",
    "params": {
      "resetUrl": "https://app.thrivewealthylife.com/reset-password?token=test123"
    }
  }'
```

**Expected Result:**
- Subject: "🔐 Reset Your Thrive Wealthy Life Password"
- Contains: Reset button, security notice, expiration warning
- Link works and goes to reset page

---

### **Test 3: Subscription Confirmation Email** 🎊
```bash
curl -X POST http://localhost:3000/api/email/test \
  -H "Content-Type: application/json" \
  -d '{
    "type": "subscription",
    "to": "your-email@example.com",
    "params": {
      "planName": "Premium Monthly"
    }
  }'
```

**Expected Result:**
- Subject: "🎊 Your Thrive Wealthy Life Subscription is Active!"
- Contains: Premium benefits list, manage subscription button
- Professional and celebratory tone

---

### **Test 4: Payment Receipt Email** 📧
```bash
curl -X POST http://localhost:3000/api/email/test \
  -H "Content-Type: application/json" \
  -d '{
    "type": "payment",
    "to": "your-email@example.com",
    "params": {
      "amount": "29.99",
      "currency": "USD",
      "invoiceNumber": "INV-12345",
      "planName": "Premium Monthly"
    }
  }'
```

**Expected Result:**
- Subject: "📧 Payment Receipt - $29.99 USD"
- Contains: Amount, date, invoice number, plan details
- Professional receipt format

---

### **Test 5: Order Confirmation Email** 🎉
```bash
curl -X POST http://localhost:3000/api/email/test \
  -H "Content-Type: application/json" \
  -d '{
    "type": "order",
    "to": "your-email@example.com",
    "params": {
      "orderNumber": "ORD-12345",
      "items": [
        { "name": "Premium Monthly Subscription", "quantity": 1, "price": "29.99" }
      ],
      "total": "29.99",
      "currency": "USD"
    }
  }'
```

**Expected Result:**
- Subject: "🎉 Order Confirmation - #ORD-12345"
- Contains: Order details table, total amount, order number
- Professional order confirmation format

---

## 🚀 **TEST IN PRODUCTION**

### **Setup Production Testing:**

1. **Set Environment Variable in Vercel:**
```bash
EMAIL_TEST_SECRET=your-super-secure-secret-change-this-to-random-string
```

2. **Test Welcome Email:**
```bash
curl -X POST https://app.thrivewealthylife.com/api/email/test \
  -H "Content-Type: application/json" \
  -H "x-test-secret: your-super-secure-secret-change-this-to-random-string" \
  -d '{
    "type": "welcome",
    "to": "your-email@example.com",
    "params": { "name": "Production Test" }
  }'
```

**Security Note:** The test endpoint is protected in production and requires the secret header!

---

## 🔄 **TEST AUTOMATED EMAIL FLOWS**

### **Flow 1: User Registration → Welcome Email**

1. Go to: https://app.thrivewealthylife.com/register
2. Sign up with a real email address
3. Check inbox for welcome email
4. Verify:
   - ✅ Email received within 30 seconds
   - ✅ Subject line correct
   - ✅ All links work
   - ✅ Images load properly
   - ✅ CTA buttons are clickable

---

### **Flow 2: Password Reset → Reset Email**

1. Go to: https://app.thrivewealthylife.com/login
2. Click "Forgot Password?"
3. Enter your email
4. Check inbox for reset email
5. Verify:
   - ✅ Email received within 30 seconds
   - ✅ Reset link works
   - ✅ Link expires after 1 hour
   - ✅ Security warnings visible

---

### **Flow 3: Subscription → Confirmation Emails**

1. Sign in to your account
2. Go to: https://app.thrivewealthylife.com/pricing
3. Click "Subscribe" on Premium plan
4. Complete Stripe checkout (use test card: 4242 4242 4242 4242)
5. Check inbox for emails:
   - ✅ Order confirmation email (immediate)
   - ✅ Subscription confirmation email (within 1 minute)
   - ✅ Payment receipt email (within 1 minute)

---

### **Flow 4: Stripe Webhook → Email Triggers**

1. Go to Stripe Dashboard: https://dashboard.stripe.com/webhooks
2. Find your webhook endpoint
3. Click "Send test webhook"
4. Select event: `checkout.session.completed`
5. Verify:
   - ✅ Webhook received successfully
   - ✅ Order created in database
   - ✅ Confirmation email sent
   - ✅ User plan updated

---

## 📊 **EMAIL DELIVERY MONITORING**

### **Check Resend Dashboard:**
1. Go to: https://resend.com/emails
2. View sent emails
3. Check:
   - ✅ Delivery rate (should be 95%+)
   - ✅ Open rate (track engagement)
   - ✅ Bounce rate (should be <2%)
   - ✅ No spam complaints

### **Monitor Failed Emails:**
```bash
# Check Resend logs for failures
https://resend.com/emails?status=failed
```

---

## 🐛 **TROUBLESHOOTING**

### **Problem: Emails Not Sending**

**Check 1: Resend API Key**
```bash
# Verify key is set correctly
echo $RESEND_API_KEY
```

**Check 2: Domain Verification**
1. Go to: https://resend.com/domains
2. Verify domain has green checkmark
3. Check DNS records are set correctly

**Check 3: Email Service Status**
```bash
# Test Resend API directly
curl -X POST https://api.resend.com/emails \
  -H "Authorization: Bearer YOUR_RESEND_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "from": "test@yourdomain.com",
    "to": "test@example.com",
    "subject": "Test",
    "html": "<p>Test</p>"
  }'
```

---

### **Problem: Welcome Email Not Triggered**

**Check 1: Supabase Auth Settings**
1. Go to: Supabase Dashboard → Authentication → Email Templates
2. Verify email confirmation is enabled
3. Check redirect URL is set

**Check 2: API Route**
```bash
# Test welcome endpoint directly
curl -X POST http://localhost:3000/api/email/welcome \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_USER_TOKEN"
```

---

### **Problem: Stripe Webhook Not Triggering Emails**

**Check 1: Webhook Endpoint**
- URL: `https://app.thrivewealthylife.com/api/billing/webhook`
- Events: `checkout.session.completed`, `customer.subscription.created`, etc.

**Check 2: Webhook Secret**
```bash
# Verify webhook secret matches
echo $STRIPE_WEBHOOK_SECRET
```

**Check 3: Test Webhook**
```bash
# Use Stripe CLI to test
stripe trigger checkout.session.completed
```

---

## ✅ **PRE-LAUNCH EMAIL CHECKLIST**

### **Configuration:**
- [ ] RESEND_API_KEY set in Vercel
- [ ] EMAIL_FROM domain verified in Resend
- [ ] EMAIL_REPLY_TO set correctly
- [ ] EMAIL_TEST_SECRET set for production testing
- [ ] Supabase redirect URLs configured

### **Testing:**
- [ ] Welcome email sends successfully
- [ ] Password reset email works
- [ ] Subscription confirmation email sends
- [ ] Payment receipt email sends
- [ ] Order confirmation email sends
- [ ] All email links work correctly
- [ ] Images load in all email clients
- [ ] Emails look good on mobile devices

### **Production Verification:**
- [ ] Test real user signup flow
- [ ] Test real payment flow
- [ ] Monitor Resend dashboard for 24 hours
- [ ] Check spam folder (emails should not go there)
- [ ] Verify delivery rate is 95%+
- [ ] No bounce or complaint issues

### **Email Client Testing:**
- [ ] Gmail (desktop & mobile)
- [ ] Outlook (desktop & web)
- [ ] Apple Mail (macOS & iOS)
- [ ] Yahoo Mail
- [ ] ProtonMail (if targeting privacy-conscious users)

---

## 📧 **EMAIL BEST PRACTICES**

### **Deliverability:**
1. **Always use verified domain** (thrivewealthylife.com)
2. **Set up SPF, DKIM, DMARC records** (Resend provides these)
3. **Avoid spam trigger words** (free, guarantee, click here)
4. **Include unsubscribe link** (in marketing emails)
5. **Monitor bounce rates** (remove invalid emails)

### **Design:**
1. **Keep emails under 102KB** (Gmail clips larger emails)
2. **Use inline CSS** (better email client compatibility)
3. **Mobile-first design** (60%+ users read on mobile)
4. **Test in multiple clients** (emails render differently)
5. **Include plain text version** (accessibility)

### **Content:**
1. **Clear subject lines** (45-60 characters max)
2. **Personalization** (use user's name)
3. **Single call-to-action** (don't overwhelm)
4. **Professional tone** (match brand voice)
5. **Value-focused** (what's in it for them?)

---

## 🎯 **LAUNCH DAY EMAIL CHECKLIST**

**Morning of Launch:**
- [ ] Final test of all email flows
- [ ] Verify Resend dashboard is accessible
- [ ] Check bounce/complaint rates are normal
- [ ] Set up email monitoring alerts
- [ ] Have backup email provider ready (SendGrid)

**During Launch:**
- [ ] Monitor welcome emails going out
- [ ] Watch for delivery issues
- [ ] Respond to any email complaints quickly
- [ ] Check spam rates don't spike

**Post-Launch:**
- [ ] Review email analytics daily for first week
- [ ] Adjust templates based on open rates
- [ ] A/B test subject lines
- [ ] Collect user feedback on emails

---

## 🚀 **YOUR EMAIL SYSTEM IS READY!**

You now have:
✅ Professional, branded email templates
✅ All transactional email types covered
✅ Testing tools for development & production
✅ Automated email triggers for user actions
✅ Monitoring and troubleshooting guides

**Next Steps:**
1. Test all 5 email types in development
2. Set EMAIL_TEST_SECRET in Vercel
3. Test in production with real email
4. Monitor Resend dashboard for 24 hours
5. Launch with confidence! 📧✨

Your email system is production-ready! 🎉