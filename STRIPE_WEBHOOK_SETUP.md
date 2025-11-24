# Stripe Webhook Setup Guide

This guide covers setting up Stripe webhooks for both local development and production environments.

## Prerequisites

1. **Install Stripe CLI** (if not already installed):

### macOS (Homebrew)
```bash
brew install stripe/stripe-cli/stripe
```

### Windows (Scoop)
```bash
scoop bucket add stripe https://github.com/stripe/scoop-stripe-cli.git
scoop install stripe
```

### Linux
```bash
wget https://github.com/stripe/stripe-cli/releases/latest/download/stripe_linux_x86_64.tar.gz
tar -xvf stripe_linux_x86_64.tar.gz
sudo mv stripe /usr/local/bin
```

2. **Login to Stripe CLI:**
```bash
stripe login
```
This will open your browser to authenticate with your Stripe account.

---

## Local Development Setup

### Step 1: Forward Webhooks to Localhost

Run this command to forward Stripe webhooks to your local development server:

```bash
stripe listen --forward-to localhost:3000/api/billing/webhook
```

**What this does:**
- Creates a temporary webhook endpoint in Stripe
- Forwards all webhook events to your local server
- Provides a webhook signing secret (starts with `whsec_`)

### Step 2: Update Local Environment

When you run the `stripe listen` command, you'll see output like:

```
> Ready! Your webhook signing secret is whsec_1234567890abcdefghijklmnopqrstuvwxyz (^C to quit)
```

**Copy this secret** and add it to your `.env.local` file:

```env
STRIPE_WEBHOOK_SECRET=whsec_1234567890abcdefghijklmnopqrstuvwxyz
```

### Step 3: Test Webhooks Locally

In a separate terminal, trigger test events:

```bash
# Test checkout completion
stripe trigger checkout.session.completed

# Test subscription creation
stripe trigger customer.subscription.created

# Test subscription update
stripe trigger customer.subscription.updated

# Test invoice payment
stripe trigger invoice.paid
```

### Step 4: View Webhook Events

The Stripe CLI will show all incoming webhook events in real-time:

```
2025-11-24 12:53:36   --> checkout.session.completed [evt_1234567890]
2025-11-24 12:53:37   <-- [200] POST http://localhost:3000/api/billing/webhook [evt_1234567890]
```

---

## Production Setup

### Step 1: Configure Webhook in Stripe Dashboard

1. Go to [Stripe Dashboard → Developers → Webhooks](https://dashboard.stripe.com/webhooks)
2. Click **"Add endpoint"**
3. Enter your production URL:
   ```
   https://app.thrivewealthylife.com/api/billing/webhook
   ```

### Step 2: Select Events to Listen To

Select the following events (these are the ones your webhook handler processes):

- ✅ `checkout.session.completed`
- ✅ `customer.subscription.created`
- ✅ `customer.subscription.updated`
- ✅ `invoice.paid`

### Step 3: Get Production Webhook Secret

After creating the endpoint:

1. Click on the webhook endpoint in the dashboard
2. Click **"Reveal"** next to **Signing secret**
3. Copy the secret (starts with `whsec_`)

### Step 4: Update Production Environment Variables

Add the webhook secret to your production environment:

**For Vercel:**
```bash
vercel env add STRIPE_WEBHOOK_SECRET production
```

Then paste your production webhook secret when prompted.

**Or update via Vercel Dashboard:**
1. Go to your project settings
2. Navigate to **Environment Variables**
3. Update `STRIPE_WEBHOOK_SECRET` with the production secret

---

## Webhook Handler Details

Your webhook handler processes these events:

### `checkout.session.completed`
- Upgrades user to Premium or Lifetime plan
- Creates order record via Edge Function
- Syncs with CRM

### `customer.subscription.created` / `updated`
- Updates user plan based on subscription
- Handles recurring subscription changes

### `invoice.paid`
- Reserved for future one-time invoice handling

---

## Testing Webhooks

### Local Testing with Stripe CLI

```bash
# 1. Start webhook forwarding
stripe listen --forward-to localhost:3000/api/billing/webhook

# 2. In another terminal, create a test checkout session
stripe checkout sessions create \
  --mode payment \
  --line-items '[{"price": "price_1234567890", "quantity": 1}]' \
  --success-url "https://localhost:3000/thank-you" \
  --cancel-url "https://localhost:3000/pricing"

# 3. Complete the checkout in the test mode
# The webhook will fire automatically
```

### Production Testing

1. Use Stripe test mode first (use test API keys)
2. Create a test checkout session in your app
3. Complete the payment with test card: `4242 4242 4242 4242`
4. Check webhook logs in Stripe Dashboard
5. Verify in your Supabase database that:
   - User plan was updated
   - Order was created
   - CRM sync occurred

---

## Monitoring & Debugging

### View Webhook Logs in Stripe Dashboard

1. Go to [Stripe Dashboard → Developers → Webhooks](https://dashboard.stripe.com/webhooks)
2. Click on your webhook endpoint
3. View **Recent events** tab for:
   - Event type
   - Response status
   - Response body
   - Retry attempts

### Common Issues

**❌ Webhook signature verification failed**
- **Cause:** Wrong webhook secret
- **Fix:** Update `STRIPE_WEBHOOK_SECRET` with the correct secret from Stripe

**❌ 404 Not Found**
- **Cause:** Incorrect webhook URL
- **Fix:** Verify URL is `https://app.thrivewealthylife.com/api/billing/webhook`

**❌ 500 Internal Server Error**
- **Cause:** Error in webhook handler code
- **Fix:** Check Vercel logs for error details

### View Logs

**Vercel (Production):**
```bash
vercel logs [deployment-url]
```

**Local:**
Check your terminal where Next.js is running for console output.

---

## Security Best Practices

1. **Always verify webhook signatures** (already implemented in your handler)
2. **Use environment variables** for secrets (already configured)
3. **Enable webhook signing** in Stripe Dashboard
4. **Monitor failed webhooks** and set up alerts
5. **Use HTTPS only** for production webhooks
6. **Implement idempotency** to prevent duplicate processing

---

## Quick Reference Commands

```bash
# Login to Stripe CLI
stripe login

# Forward to local dev server
stripe listen --forward-to localhost:3000/api/billing/webhook

# Test specific event
stripe trigger checkout.session.completed

# View recent events
stripe events list

# Resend a specific event
stripe events resend evt_1234567890

# View webhook endpoint details
stripe webhook-endpoints list
```

---

## Support

If you encounter issues:

1. Check [Stripe CLI Documentation](https://stripe.com/docs/stripe-cli)
2. Review [Webhook Best Practices](https://stripe.com/docs/webhooks/best-practices)
3. Contact Stripe Support if webhook events aren't being delivered
