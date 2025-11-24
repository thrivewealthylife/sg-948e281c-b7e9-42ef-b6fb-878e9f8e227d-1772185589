
# Tarvent Transactional Email Integration Guide

Complete guide for using Tarvent for transactional emails in Thrive Wealthy Life.

## Overview

This integration uses Tarvent **exclusively for transactional emails** - not for marketing/campaign emails.

**Transactional emails include:**
- ✅ Welcome emails after registration
- ✅ Order confirmations after purchase
- ✅ Password reset emails
- ✅ Account notifications
- ✅ System-triggered, one-to-one communications

**NOT included (use a separate marketing platform for these):**
- ❌ Newsletters
- ❌ Promotional campaigns
- ❌ Re-engagement emails
- ❌ Behavioral email sequences
- ❌ Bulk communications

---

## Quick Start

### 1. Environment Setup

Add to your `.env.local`:

```env
NEXT_PUBLIC_TARVENT_API_KEY=your_tarvent_api_key_here
NEXT_PUBLIC_TARVENT_API_URL=https://api.tarvent.com/v1
```

### 2. Test the Integration

**Option A: Use the Test Page (Easiest)**

1. Navigate to: `https://app.thrivewealthylife.com/test/tarvent`
2. Select email type
3. Enter your email address
4. Click "Send Test Email"
5. Check your inbox!

**Option B: Use CURL**

```bash
curl -X POST https://app.thrivewealthylife.com/api/test/tarvent-test \
  -H "Content-Type: application/json" \
  -d '{"email": "your@email.com", "type": "welcome"}'
```

**Option C: Use the Real User Flows**

1. **Welcome Email:** Register a new account
2. **Order Confirmation:** Complete a Stripe checkout

---

## Email Templates

Create these templates in your Tarvent dashboard before testing:

### 1. Welcome Email Template

- **Template ID:** `welcome_email`
- **Subject:** `Welcome to Thrive Wealthy Life! 🌟`
- **Required Variables:**
  - `{{first_name}}` - User's first name
  - `{{app_url}}` - App home URL
  - `{{login_url}}` - Login page URL
  - `{{support_email}}` - Support email

**Sample HTML:**
```html
<h1>Welcome to Thrive Wealthy Life, {{first_name}}!</h1>
<p>We're excited to have you start your transformation journey.</p>
<p><a href="{{login_url}}">Login to your account</a></p>
<p>Need help? Contact us at <a href="mailto:{{support_email}}">{{support_email}}</a></p>
```

### 2. Order Confirmation Template

- **Template ID:** `order_confirmation`
- **Subject:** `Order Confirmation - {{plan_name}}`
- **Required Variables:**
  - `{{first_name}}` - User's first name
  - `{{order_id}}` - Stripe order ID
  - `{{plan_name}}` - Plan name (Premium/Lifetime)
  - `{{amount}}` - Formatted amount
  - `{{currency}}` - Currency code
  - `{{app_url}}` - App home URL
  - `{{support_email}}` - Support email

**Sample HTML:**
```html
<h1>Thank you for your purchase, {{first_name}}!</h1>
<p><strong>Order ID:</strong> {{order_id}}</p>
<p><strong>Plan:</strong> {{plan_name}}</p>
<p><strong>Amount:</strong> {{currency}} {{amount}}</p>
<p><a href="{{app_url}}">Access your premium features now</a></p>
<p>Questions? Email us at <a href="mailto:{{support_email}}">{{support_email}}</a></p>
```

### 3. Password Reset Template

- **Template ID:** `password_reset`
- **Subject:** `Reset Your Password - Thrive Wealthy Life`
- **Required Variables:**
  - `{{reset_link}}` - Password reset URL
  - `{{support_email}}` - Support email

**Sample HTML:**
```html
<h1>Password Reset Request</h1>
<p>Click the link below to reset your password:</p>
<p><a href="{{reset_link}}">Reset Password</a></p>
<p>If you didn't request this, please ignore this email.</p>
<p>Need help? Contact <a href="mailto:{{support_email}}">{{support_email}}</a></p>
```

### 4. Upgrade Confirmation Template

- **Template ID:** `upgrade_confirmation`
- **Subject:** `Welcome to {{plan_name}}! 🎉`
- **Required Variables:**
  - `{{first_name}}` - User's first name
  - `{{plan_name}}` - Plan name
  - `{{app_url}}` - App home URL
  - `{{features_url}}` - Features page URL
  - `{{support_email}}` - Support email

**Sample HTML:**
```html
<h1>Congratulations, {{first_name}}!</h1>
<p>You're now on the {{plan_name}}. Welcome to the premium experience!</p>
<p><a href="{{features_url}}">Explore your new features</a></p>
<p>Questions? Contact us at <a href="mailto:{{support_email}}">{{support_email}}</a></p>
```

---

## Testing Guide

### Manual Testing (Test Page)

1. **Navigate to test page:**
   ```
   https://app.thrivewealthylife.com/test/tarvent
   ```

2. **For each email type:**
   - Select email type from dropdown
   - Enter your real email address
   - Click "Send Test Email"
   - Check inbox (and spam folder!)
   - Verify all content displays correctly
   - Test all links work

3. **Verification checklist:**
   - [ ] Email arrives within 1 minute
   - [ ] Subject line is correct
   - [ ] All variables render (no `{{variable_name}}` visible)
   - [ ] Links work and go to correct URLs
   - [ ] Images load (if any)
   - [ ] Formatting looks good on desktop
   - [ ] Formatting looks good on mobile
   - [ ] Email is not in spam folder

### API Testing (CURL)

```bash
# Test welcome email
curl -X POST http://localhost:3000/api/test/tarvent-test \
  -H "Content-Type: application/json" \
  -d '{"email": "test@example.com", "type": "welcome", "firstName": "John"}'

# Test order confirmation
curl -X POST http://localhost:3000/api/test/tarvent-test \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "type": "order",
    "orderId": "ses_test123",
    "planName": "Premium Plan",
    "amount": 9900,
    "currency": "usd",
    "firstName": "John"
  }'

# Test password reset
curl -X POST http://localhost:3000/api/test/tarvent-test \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "type": "password_reset",
    "resetLink": "https://app.thrivewealthylife.com/reset-password?token=test123"
  }'
```

### Integration Testing (Real Flows)

**Test Welcome Email:**
1. Go to `/register`
2. Create a new account with a real email
3. Check email inbox for welcome message
4. Verify login link works

**Test Order Confirmation:**
1. Go to `/pricing`
2. Click "Upgrade" on Premium plan
3. Complete Stripe checkout with test card: `4242 4242 4242 4242`
4. Check email for order confirmation
5. Verify order details are correct

---

## Implementation Details

### Current Integrations

#### 1. User Registration → Welcome Email

**File:** `src/contexts/AuthContext.tsx`

```typescript
// After successful sign up
await tarventService.sendWelcomeEmail(
  currentUser.email,
  firstName
);
```

**Trigger:** User completes registration form
**Template:** `welcome_email`

#### 2. Purchase Complete → Order Confirmation

**File:** `src/pages/api/billing/webhook.ts`

```typescript
// After Stripe checkout completed
await tarventService.sendOrderConfirmationEmail(
  profile.email,
  {
    orderId: session.id,
    planName: "Premium Plan",
    amount: session.amount_total,
    currency: session.currency,
    firstName: profile.full_name?.split(" ")[0],
  }
);
```

**Trigger:** Stripe webhook `checkout.session.completed`
**Template:** `order_confirmation`

---

## Error Handling

### Non-Blocking Pattern

All email functions use a non-blocking pattern to prevent disrupting user experience:

```typescript
// User registration continues even if email fails
void tarventService.sendWelcomeEmail(email, firstName)
  .catch(err => console.error("[Tarvent] Error:", err));
```

**Benefits:**
- Registration/checkout completes successfully
- Email errors don't block user flows
- Errors are logged for debugging
- Can retry failed emails manually

### Common Errors

**Error: "Tarvent not configured"**
- **Cause:** Missing `NEXT_PUBLIC_TARVENT_API_KEY`
- **Fix:** Add API key to `.env.local`

**Error: "Template not found"**
- **Cause:** Template ID doesn't exist in Tarvent
- **Fix:** Create template in Tarvent dashboard with correct ID

**Error: "Invalid variable"**
- **Cause:** Template uses variables not provided in code
- **Fix:** Update template or add missing variables to function call

**Error: "API authentication failed"**
- **Cause:** Invalid or expired API key
- **Fix:** Generate new API key in Tarvent dashboard

---

## Monitoring

### Check Email Delivery

1. **Tarvent Dashboard:**
   - View sent emails
   - Check delivery status
   - Monitor open/click rates
   - Track bounces/failures

2. **Server Logs:**
   ```bash
   # Look for these messages:
   [Tarvent] Welcome email sent successfully to: user@example.com
   [Tarvent] Order confirmation sent to: user@example.com
   [Tarvent] Failed to send email: <error details>
   ```

3. **Production Logs (Vercel):**
   ```bash
   vercel logs [deployment-url] | grep Tarvent
   ```

### Health Checks

**Daily:**
- Check Tarvent dashboard for failed sends
- Monitor bounce rate (should be <2%)
- Verify API key is not expired

**Weekly:**
- Review email open rates
- Check spam complaints
- Test sample emails still work

---

## Best Practices

1. **Always use templates** - Don't send raw HTML
2. **Test before production** - Use test emails first
3. **Monitor delivery rates** - Check Tarvent dashboard
4. **Handle errors gracefully** - Non-blocking pattern
5. **Keep it transactional** - Not for marketing
6. **Clear subject lines** - Action-oriented
7. **Mobile-friendly** - Test on mobile devices
8. **Accessible content** - Use semantic HTML

---

## Production Checklist

Before going live with Tarvent emails:

- [ ] API key configured in production environment
- [ ] All 4 templates created in Tarvent dashboard
- [ ] Test each email type via test page
- [ ] Verify emails arrive quickly (<1 minute)
- [ ] Check all template variables render correctly
- [ ] Test all links work from emails
- [ ] Verify emails display correctly on mobile
- [ ] Confirm emails not going to spam
- [ ] Test real registration flow
- [ ] Test real purchase flow
- [ ] Monitor Tarvent dashboard for 24 hours
- [ ] Document any custom templates added

---

## Support Resources

- **Tarvent Documentation:** https://docs.tarvent.com
- **Tarvent API Reference:** https://docs.tarvent.com/api
- **Test Page:** `/test/tarvent`
- **Test API:** `/api/test/tarvent-test`

---

## Quick Reference

### Send Emails Programmatically

```typescript
// Welcome email
await tarventService.sendWelcomeEmail(email, firstName);

// Order confirmation
await tarventService.sendOrderConfirmationEmail(email, {
  orderId, planName, amount, currency, firstName
});

// Password reset
await tarventService.sendPasswordResetEmail(email, resetLink);

// Upgrade confirmation
await tarventService.sendUpgradeConfirmationEmail(email, planName, firstName);

// Generic notification
await tarventService.sendNotificationEmail(email, subject, htmlMessage);
```

### Test via API

```bash
# Test any email type
curl -X POST https://app.thrivewealthylife.com/api/test/tarvent-test \
  -H "Content-Type: application/json" \
  -d '{"email": "your@email.com", "type": "welcome"}'
```

### Check Configuration

```typescript
// In browser console
console.log("Tarvent configured:", !!process.env.NEXT_PUBLIC_TARVENT_API_KEY);
```

---

## Troubleshooting

**Emails not arriving:**
1. Check API key is correct
2. Verify template IDs match
3. Check Tarvent dashboard for errors
4. Look at server logs for failures
5. Test with different email provider

**Variables not rendering:**
1. Verify template uses correct variable names
2. Check all variables are provided in code
3. Use exact casing (case-sensitive)

**Emails in spam:**
1. Set up SPF records in DNS
2. Set up DKIM in Tarvent
3. Use verified sender domain
4. Ask users to whitelist your domain

---

## Next Steps

1. ✅ Test all email types using `/test/tarvent`
2. ✅ Verify templates exist in Tarvent dashboard
3. ✅ Complete production checklist above
4. ✅ Monitor first 100 emails for issues
5. ⚠️ Consider adding more transactional emails:
   - Account verification
   - Email change confirmation
   - Security alerts
   - Payment failures
