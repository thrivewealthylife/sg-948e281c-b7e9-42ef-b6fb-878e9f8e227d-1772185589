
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

## Setup

### 1. Environment Variables

Add these to your `.env.local`:

```env
NEXT_PUBLIC_TARVENT_API_KEY=your_tarvent_api_key_here
NEXT_PUBLIC_TARVENT_API_URL=https://api.tarvent.com/v1
```

### 2. Create Email Templates in Tarvent

Create these transactional email templates in your Tarvent dashboard:

#### Welcome Email Template
- **Template ID:** `welcome_email`
- **Subject:** Welcome to Thrive Wealthy Life! 🌟
- **Variables:**
  - `{{first_name}}` - User's first name
  - `{{app_url}}` - App URL
  - `{{login_url}}` - Login page URL
  - `{{support_email}}` - Support email address

#### Password Reset Template
- **Template ID:** `password_reset`
- **Subject:** Reset Your Password - Thrive Wealthy Life
- **Variables:**
  - `{{reset_link}}` - Password reset link
  - `{{support_email}}` - Support email address

#### Order Confirmation Template
- **Template ID:** `order_confirmation`
- **Subject:** Order Confirmation - {{plan_name}}
- **Variables:**
  - `{{first_name}}` - User's first name
  - `{{order_id}}` - Stripe order/session ID
  - `{{plan_name}}` - Name of purchased plan
  - `{{amount}}` - Purchase amount (formatted)
  - `{{currency}}` - Currency code
  - `{{app_url}}` - App URL
  - `{{support_email}}` - Support email address

#### Upgrade Confirmation Template
- **Template ID:** `upgrade_confirmation`
- **Subject:** Welcome to {{plan_name}}! 🎉
- **Variables:**
  - `{{first_name}}` - User's first name
  - `{{plan_name}}` - Name of plan
  - `{{app_url}}` - App URL
  - `{{features_url}}` - Features/explore page URL
  - `{{support_email}}` - Support email address

---

## Implementation

### Transactional Email Service

The `tarventService.ts` provides these functions:

#### Send Welcome Email
```typescript
await tarventService.sendWelcomeEmail(
  "user@example.com",
  "John" // optional first name
);
```

**When to use:**
- After successful user registration
- Implemented in: `AuthContext.tsx`

#### Send Password Reset Email
```typescript
await tarventService.sendPasswordResetEmail(
  "user@example.com",
  "https://app.thrivewealthylife.com/reset-password?token=..."
);
```

**When to use:**
- When user requests password reset
- Implement in: Password reset flow

#### Send Order Confirmation
```typescript
await tarventService.sendOrderConfirmationEmail(
  "user@example.com",
  {
    orderId: "ses_abc123",
    planName: "Premium Plan",
    amount: 9900, // in cents
    currency: "usd",
    firstName: "John"
  }
);
```

**When to use:**
- After successful Stripe checkout
- Implemented in: `/api/billing/webhook.ts`

#### Send Upgrade Confirmation
```typescript
await tarventService.sendUpgradeConfirmationEmail(
  "user@example.com",
  "Premium Plan",
  "John" // optional first name
);
```

**When to use:**
- After plan upgrade/downgrade
- Can be added to billing webhook or settings page

#### Send Generic Notification
```typescript
await tarventService.sendNotificationEmail(
  "user@example.com",
  "Important Account Update",
  "<p>Your account has been updated...</p>"
);
```

**When to use:**
- Custom system notifications
- Account status changes
- Administrative alerts

---

## Current Integrations

### 1. User Registration → Welcome Email

**Location:** `src/contexts/AuthContext.tsx`

```typescript
// After successful registration
await tarventService.sendWelcomeEmail(
  currentUser.email,
  firstName
);
```

### 2. Purchase Complete → Order Confirmation

**Location:** `src/pages/api/billing/webhook.ts`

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

---

## Testing

### Local Testing

1. **Test Welcome Email:**
```typescript
// Register a new user through your app
// Check email inbox for welcome message
```

2. **Test Order Confirmation:**
```bash
# Use Stripe test card: 4242 4242 4242 4242
# Complete checkout flow
# Check email for order confirmation
```

3. **Test Password Reset (when implemented):**
```typescript
// Trigger password reset flow
// Check email for reset link
```

### Verify Email Delivery

1. Check Tarvent dashboard for sent emails
2. View email logs and delivery status
3. Monitor bounce/failure rates

---

## Error Handling

All Tarvent email functions are **non-blocking**:

```typescript
// Uses void promise pattern - doesn't block user experience
void tarventService.sendWelcomeEmail(email, firstName)
  .catch(err => console.error("[Tarvent] Error:", err));
```

**Benefits:**
- User registration/checkout completes successfully even if email fails
- Errors are logged but don't break user flows
- Can retry or send emails manually if needed

---

## Monitoring & Debugging

### Enable Debug Logging

Check your server logs for Tarvent activity:

```bash
# Look for these log messages:
[Tarvent] Welcome email sent successfully to: user@example.com
[Tarvent] Order confirmation sent to: user@example.com
[Tarvent] Failed to send welcome email: <error>
```

### Common Issues

**❌ Email not sending**
- **Cause:** Invalid API key or template ID
- **Fix:** 
  - Verify `NEXT_PUBLIC_TARVENT_API_KEY` in `.env.local`
  - Confirm template IDs match your Tarvent dashboard

**❌ Template variable errors**
- **Cause:** Missing or incorrect variables in template
- **Fix:** Ensure all variables used in template are provided in code

**❌ API authentication failed**
- **Cause:** Expired or incorrect API key
- **Fix:** Generate new API key in Tarvent dashboard

---

## Best Practices

1. **Always use templates** - Don't send raw HTML directly
2. **Test in development** - Use test email addresses before production
3. **Monitor delivery rates** - Check Tarvent dashboard regularly
4. **Handle errors gracefully** - Use non-blocking pattern with void promises
5. **Keep it transactional** - Don't use for marketing emails
6. **Respect user preferences** - Honor unsubscribe requests
7. **Use meaningful subjects** - Clear, action-oriented subject lines

---

## Migration from Marketing Setup

If you previously had Tarvent set up for marketing:

1. ✅ Remove webhook handler (`/api/webhooks/tarvent.ts`) - **DONE**
2. ✅ Remove activity tracking from `progressService.ts` - **DONE**
3. ✅ Remove user tagging and segmentation - **DONE**
4. ✅ Simplify `tarventService.ts` to transactional only - **DONE**
5. ⚠️ Remove database columns (optional):
   ```sql
   ALTER TABLE profiles DROP COLUMN IF EXISTS last_email_engagement;
   ALTER TABLE profiles DROP COLUMN IF EXISTS email_bounced;
   ALTER TABLE profiles DROP COLUMN IF EXISTS email_bounce_reason;
   ALTER TABLE profiles DROP COLUMN IF EXISTS email_unsubscribed;
   ALTER TABLE profiles DROP COLUMN IF EXISTS email_unsubscribed_at;
   ```

---

## Support

**Tarvent Documentation:** https://docs.tarvent.com
**Tarvent API Reference:** https://docs.tarvent.com/api
**TWL Support:** contact@thrivewealthylife.com

---

## Quick Reference

```typescript
// Send welcome email
await tarventService.sendWelcomeEmail(email, firstName);

// Send password reset
await tarventService.sendPasswordResetEmail(email, resetLink);

// Send order confirmation
await tarventService.sendOrderConfirmationEmail(email, {
  orderId, planName, amount, currency, firstName
});

// Send upgrade confirmation
await tarventService.sendUpgradeConfirmationEmail(email, planName, firstName);

// Send custom notification
await tarventService.sendNotificationEmail(email, subject, htmlMessage);
```
