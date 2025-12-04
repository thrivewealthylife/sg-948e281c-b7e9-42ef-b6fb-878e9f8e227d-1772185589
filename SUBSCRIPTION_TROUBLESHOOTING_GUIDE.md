# Subscription Troubleshooting Guide

## Overview
This guide helps you debug why a user might still see "Free Plan" after purchasing a subscription.

## Complete Subscription Flow

### 1. User Initiates Checkout
**Location:** `src/pages/pricing.tsx` → `startCheckout()` function

**What happens:**
- User clicks "Start Monthly/Yearly Plan"
- Frontend calls `billingService.startCheckout()` with:
  - `planType`: "premium"
  - `billingInterval`: "month" or "year"
  - `promotionCodeId`: (if coupon applied)
  - `userId`: from authenticated user

### 2. Checkout Session Created
**Location:** `src/pages/api/billing/create-checkout-session.ts`

**What happens:**
- API endpoint creates Stripe checkout session
- **CRITICAL:** Metadata is attached to the session:
  ```typescript
  metadata: {
    user_id: userId,        // Supabase user ID
    plan: "premium",        // Plan type
    billing_interval: "month" or "year"
  }
  ```
- User is redirected to Stripe checkout page

### 3. User Completes Payment
**Location:** Stripe checkout page

**What happens:**
- User enters payment details
- Stripe processes payment
- Stripe redirects user back to: `/thank-you?session_id={CHECKOUT_SESSION_ID}`

### 4. Stripe Sends Webhook
**Location:** `src/pages/api/billing/webhook.ts`

**What happens:**
- Stripe sends `checkout.session.completed` event to your backend
- Webhook verifies signature (security check)
- Webhook extracts metadata from the session:
  ```typescript
  const userId = session.metadata?.user_id
  const plan = session.metadata?.plan
  const billingInterval = session.metadata?.billing_interval
  ```
- Webhook updates `profiles` table:
  ```typescript
  await admin.from("profiles").update({ 
    plan: "premium",
    billing_interval: "month" or "year",
    subscription_status: "active",
    subscription_type: "premium",
    updated_at: new Date().toISOString()
  }).eq("id", userId);
  ```
- Webhook invalidates profile cache:
  ```typescript
  profileService.forceInvalidateCache();
  ```

### 5. User Returns to Thank You Page
**Location:** `src/pages/thank-you.tsx`

**What happens:**
- Page loads with `session_id` in URL
- **NEW:** Profile is automatically refreshed via `useEffect`:
  ```typescript
  useEffect(() => {
    if (user && !isAuthLoading) {
      await refreshProfile();
    }
  }, [user, isAuthLoading, refreshProfile]);
  ```
- User sees updated subscription status

## Where Transaction Data Gets Saved

### 1. Primary Location: `profiles` Table

**Columns Updated:**
- `plan`: "free" → "premium" or "lifetime"
- `billing_interval`: "month", "year", or "one_time"
- `subscription_status`: "active"
- `subscription_type`: "premium" or "lifetime"
- `updated_at`: Timestamp of the update

**How to Check:**
```sql
SELECT 
  id, 
  email, 
  plan, 
  billing_interval, 
  subscription_status, 
  subscription_type,
  updated_at
FROM profiles 
WHERE email = 'user@example.com';
```

### 2. Secondary Location: `orders` Table (E-commerce Only)

**⚠️ IMPORTANT:** The `orders` table is ONLY used for e-commerce product purchases, NOT subscriptions!

The `process-checkout-order` Edge Function is designed for cart-based purchases and will return a 404 error for subscription checkouts (this is expected behavior).

**When orders table is used:**
- Physical product purchases
- Digital content purchases
- One-time product payments

**When orders table is NOT used:**
- Monthly/Yearly subscriptions
- Lifetime memberships
- Recurring payments

## Common Issues & Solutions

### Issue #1: Still Showing "Free Plan" After Purchase

**Root Cause:** Webhook never fired or failed to process

**How to Verify:**
1. Go to Stripe Dashboard → Developers → Webhooks
2. Click on your webhook endpoint
3. Look for `checkout.session.completed` events
4. Check if events show "200 OK" or errors

**Solutions:**

**A. Webhook Not Configured:**
```
Problem: No webhook endpoint exists in Stripe
Solution: 
1. Go to Stripe Dashboard → Developers → Webhooks
2. Click "Add endpoint"
3. URL: https://yourdomain.com/api/billing/webhook
4. Events to send: checkout.session.completed, customer.subscription.created, customer.subscription.updated
5. Copy the "Signing secret" (starts with whsec_)
6. Add to .env.local: STRIPE_WEBHOOK_SECRET=whsec_...
7. Restart Next.js server
```

**B. Webhook Secret Missing/Incorrect:**
```
Problem: Signature verification fails
Solution:
1. Check .env.local for STRIPE_WEBHOOK_SECRET
2. Verify it matches the secret in Stripe Dashboard
3. Restart Next.js server after updating
```

**C. Metadata Not Passed:**
```
Problem: Checkout session created without user_id in metadata
Solution:
1. Check create-checkout-session.ts logs
2. Verify userId is passed from frontend
3. Ensure metadata is correctly set in sessionParams
```

### Issue #2: Webhook Received But Profile Not Updated

**Root Cause:** Webhook processed successfully but database update failed

**How to Verify:**
1. Check webhook logs in Stripe (shows 200 OK)
2. Check database - profile still shows "free"
3. Check server logs for database errors

**Solutions:**

**A. User ID Mismatch:**
```
Problem: Metadata user_id doesn't match any profile
Solution:
1. Check if user exists in profiles table
2. Verify user_id in webhook metadata matches profile.id
3. Check for UUID vs email mismatches
```

**B. Database Permission Issues:**
```
Problem: Service role key doesn't have update permissions
Solution:
1. Verify SUPABASE_SERVICE_ROLE_KEY is set correctly
2. Check RLS policies on profiles table
3. Ensure service role can bypass RLS
```

### Issue #3: Profile Updated But Frontend Still Shows "Free"

**Root Cause:** Frontend cache not refreshing

**How to Verify:**
1. Check database - profile shows "premium"
2. Check browser - UI shows "free"
3. Refresh page - still shows "free"

**Solutions:**

**A. Profile Cache Not Invalidated:**
```
Problem: Webhook didn't invalidate profile cache
Solution:
1. Check webhook logs for "Profile cache forcefully invalidated"
2. Verify profileService.forceInvalidateCache() is called
3. Restart server to clear any stuck cache
```

**B. Frontend Not Refreshing After Redirect:**
```
Problem: Thank you page doesn't refresh profile
Solution:
✅ FIXED: Added automatic refresh in thank-you.tsx useEffect
- Profile now refreshes when page loads
- User sees updated status immediately
```

## Using the Debug Tool

### Access the Tool
URL: `http://localhost:3000/admin/debug-subscription-status`

### What It Shows:
1. **User Profile:**
   - Current plan
   - Subscription status
   - Billing interval
   - Last updated timestamp

2. **Stripe Customer:**
   - Customer ID
   - Email verification

3. **Checkout Sessions:**
   - Session status (complete/incomplete)
   - Payment status (paid/unpaid)
   - Amount and currency
   - **CRITICAL:** Metadata (shows if user_id was passed)

4. **Subscriptions:**
   - Active/inactive status
   - Current period dates
   - Creation date

5. **Diagnosis:**
   - Automated analysis of the issue
   - Root cause identification
   - Step-by-step resolution guide

### How to Use:
1. Navigate to debug page
2. Enter user's email address
3. Click "Debug"
4. Review the diagnosis section for exact issue and solution

## Manual Database Checks

### Check Profile Status:
```sql
SELECT 
  id,
  email,
  plan,
  billing_interval,
  subscription_status,
  subscription_type,
  stripe_customer_id,
  updated_at
FROM profiles
WHERE email = 'user@example.com';
```

### Check Recent Updates:
```sql
SELECT *
FROM profiles
WHERE email = 'user@example.com'
ORDER BY updated_at DESC
LIMIT 1;
```

### Force Update Profile (Emergency Fix):
```sql
UPDATE profiles
SET 
  plan = 'premium',
  billing_interval = 'year', -- or 'month'
  subscription_status = 'active',
  subscription_type = 'premium',
  updated_at = NOW()
WHERE email = 'user@example.com';
```

## Testing Checklist

### Before Launch:
- [ ] Webhook configured in Stripe Dashboard
- [ ] Webhook secret added to .env.local
- [ ] Test checkout with test card (4242 4242 4242 4242)
- [ ] Verify webhook receives event (Stripe Dashboard)
- [ ] Verify profile updates in database
- [ ] Verify user sees updated plan on thank-you page
- [ ] Test with real payment in test mode
- [ ] Switch to live mode and test with small amount

### After Launch:
- [ ] Monitor webhook logs in Stripe Dashboard
- [ ] Check database for successful profile updates
- [ ] Monitor user reports of "still showing free"
- [ ] Use debug tool to diagnose any issues
- [ ] Keep webhook secret secure (never commit to git)

## Emergency Procedures

### If Webhook Goes Down:
1. **Immediate:**
   - Check Stripe Dashboard for failed deliveries
   - Verify server is running and accessible
   - Check webhook endpoint returns 200 OK

2. **Manual Fix for Affected Users:**
   ```sql
   -- Get list of completed checkouts without profile updates
   SELECT DISTINCT metadata->>'user_id' as user_id
   FROM stripe_events -- (if you log events)
   WHERE type = 'checkout.session.completed'
   AND created > NOW() - INTERVAL '24 hours'
   -- Then manually update profiles
   ```

3. **Restore Service:**
   - Fix webhook configuration
   - Restart server if needed
   - Test with new checkout
   - Use Stripe's "Resend webhook" feature for missed events

## Key Takeaways

✅ **Normal Flow:**
1. User pays → Stripe webhook fires → Profile updated → Cache invalidated → User sees new plan

❌ **What Can Go Wrong:**
1. **Webhook not configured** → Profile never updates
2. **Metadata missing** → Webhook can't find user to update
3. **Cache not cleared** → User sees stale data
4. **Frontend not refreshing** → User sees old cached profile

🔧 **Quick Fixes:**
1. Check Stripe Dashboard webhooks FIRST
2. Use debug tool to identify exact issue
3. Manual database update as last resort
4. Always test webhook after configuration changes

## Support

If issues persist after following this guide:
1. Use the debug tool to gather diagnostic info
2. Check Stripe Dashboard webhook logs
3. Review server logs for errors
4. Contact Stripe support for webhook delivery issues
5. Check Supabase dashboard for database errors
