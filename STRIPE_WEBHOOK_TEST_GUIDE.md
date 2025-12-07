# Stripe Webhook Testing Guide

## Quick Test

### Method 1: Using the Test Endpoint (Recommended)

**Test your webhook configuration:**
```bash
curl -X POST https://YOUR-PRODUCTION-DOMAIN.com/api/test/stripe-webhook-test
```

**Test and send a test event:**
```bash
curl -X POST "https://YOUR-PRODUCTION-DOMAIN.com/api/test/stripe-webhook-test?sendTest=true"
```

**Expected Success Response:**
```json
{
  "success": true,
  "message": "✅ Webhook is fully configured and ready!",
  "details": {
    "account": { "id": "acct_...", "email": "...", "country": "..." },
    "webhook": {
      "id": "we_...",
      "url": "https://YOUR-DOMAIN.com/api/billing/webhook",
      "status": "enabled",
      "enabled_events": ["checkout.session.completed", ...]
    },
    "validation": {
      "hasRequiredEvents": true,
      "missingEvents": [],
      "isActive": true
    }
  }
}
```

### Method 2: Using Stripe Dashboard

1. **Go to:** [Stripe Dashboard → Developers → Webhooks](https://dashboard.stripe.com/webhooks)
2. **Click on your webhook endpoint**
3. **Click "Send test webhook"**
4. **Select event:** `checkout.session.completed`
5. **Click "Send test webhook"**
6. **Check the response:**
   - ✅ Status should be `200 OK`
   - ✅ Response body should show `{"received":true}`

### Method 3: Using Stripe CLI (Local Testing)

**Install Stripe CLI:**
```bash
# macOS
brew install stripe/stripe-cli/stripe

# Windows
scoop install stripe

# Linux
wget https://github.com/stripe/stripe-cli/releases/download/v1.19.4/stripe_1.19.4_linux_x86_64.tar.gz
tar -xvf stripe_1.19.4_linux_x86_64.tar.gz
```

**Forward webhooks to local endpoint:**
```bash
stripe listen --forward-to localhost:3000/api/billing/webhook
```

**Trigger test event:**
```bash
stripe trigger checkout.session.completed
```

## Webhook Configuration Checklist

- [ ] **Endpoint URL** is set to production domain (not Softgen preview URL)
- [ ] **Webhook Secret** is updated in production environment variables
- [ ] **Required Events** are enabled:
  - `checkout.session.completed`
  - `customer.subscription.created`
  - `customer.subscription.updated`
  - `invoice.paid` (optional but recommended)
- [ ] **Status** is `enabled`
- [ ] **API Version** matches your code (2024-11-20.acacia)

## Troubleshooting Common Issues

### Issue 1: 401 Unauthorized
**Cause:** Webhook secret mismatch
**Solution:**
1. Get new webhook secret from Stripe Dashboard
2. Update `STRIPE_WEBHOOK_SECRET` in production environment
3. Redeploy application

### Issue 2: 404 Not Found
**Cause:** Incorrect endpoint URL
**Solution:** 
- Verify URL is: `https://YOUR-DOMAIN.com/api/billing/webhook`
- Check Vercel deployment URL if using custom domain

### Issue 3: 500 Internal Server Error
**Cause:** Missing environment variables or Supabase configuration
**Solution:**
- Verify `STRIPE_SECRET_KEY` is set
- Verify `STRIPE_WEBHOOK_SECRET` is set
- Verify `NEXT_PUBLIC_SUPABASE_URL` is set
- Verify `SUPABASE_SERVICE_ROLE_KEY` is set

### Issue 4: Events not being processed
**Cause:** Missing required events in webhook configuration
**Solution:** Add these events in Stripe Dashboard:
- `checkout.session.completed`
- `customer.subscription.created`
- `customer.subscription.updated`

## Testing Scenarios

### Test 1: Successful Checkout
**Simulate a successful checkout session:**
1. Create a test checkout session in Stripe Dashboard
2. Complete the checkout with test card: `4242 4242 4242 4242`
3. Verify webhook receives `checkout.session.completed` event
4. Check user's plan is updated in Supabase `profiles` table

### Test 2: Subscription Update
**Simulate a subscription change:**
1. Create a test subscription
2. Update the subscription (change plan, quantity, etc.)
3. Verify webhook receives `customer.subscription.updated` event
4. Check user's subscription status is updated

### Test 3: Invoice Payment
**Simulate an invoice payment:**
1. Create a test invoice
2. Pay the invoice
3. Verify webhook receives `invoice.paid` event
4. Check payment is recorded

## Monitoring Webhook Health

### Check Recent Webhook Attempts
1. Go to [Stripe Dashboard → Developers → Webhooks](https://dashboard.stripe.com/webhooks)
2. Click on your webhook endpoint
3. View "Recent events" section
4. Look for:
   - ✅ Green checkmarks = successful
   - ❌ Red X = failed (click for details)

### View Webhook Logs
- **Stripe Dashboard:** Shows HTTP status codes and response times
- **Vercel Logs:** Shows detailed application logs
- **Supabase Logs:** Shows database updates

## Production Deployment Checklist

Before going live, verify:

- [ ] Webhook URL points to production domain
- [ ] Webhook secret is set in production environment (not development secret)
- [ ] All required events are enabled
- [ ] Test webhook with Stripe Dashboard
- [ ] Monitor first few real transactions
- [ ] Set up alerts for webhook failures
- [ ] Document webhook secret location (secure password manager)

## Need Help?

If webhook is still not working after following this guide:

1. **Run the diagnostic test:**
   ```bash
   curl -X POST https://YOUR-DOMAIN.com/api/test/stripe-webhook-test
   ```

2. **Check Stripe Dashboard webhook logs** for error details

3. **Check Vercel deployment logs** for application errors

4. **Verify environment variables** are set correctly in production

5. **Contact support** with:
   - Webhook endpoint ID (we_...)
   - Recent webhook attempt timestamps
   - Error messages from logs