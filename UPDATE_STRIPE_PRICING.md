# Update Stripe Pricing Configuration

## Problem
Your Stripe API credentials have changed, but your database still contains Price IDs from your old Stripe account. This causes checkout to fail because the Price IDs don't exist in your new Stripe account.

## Solution Steps

### Step 1: Create Products in Your NEW Stripe Account

Go to your Stripe Dashboard: https://dashboard.stripe.com/products

Create 3 products with the following details:

#### Product 1: Premium Monthly
- **Name**: Thrive Wealthy Life - Premium Monthly
- **Description**: Monthly subscription with full access
- **Pricing**: $29 CAD per month (recurring)
- **Billing Period**: Monthly
- Copy the **Price ID** (starts with `price_...`)

#### Product 2: Premium Annual  
- **Name**: Thrive Wealthy Life - Premium Annual
- **Description**: Annual subscription with full access (best value)
- **Pricing**: $199 CAD per year (recurring)
- **Billing Period**: Yearly
- Copy the **Price ID** (starts with `price_...`)

#### Product 3: Lifetime Access
- **Name**: Thrive Wealthy Life - Lifetime
- **Description**: One-time payment for lifetime access
- **Pricing**: $399 CAD one-time
- **Billing Type**: One-time payment
- Copy the **Price ID** (starts with `price_...`)

### Step 2: Update Database with New Price IDs

Once you have your 3 new Price IDs from Stripe, use the SQL script below to update your database.

**IMPORTANT**: Replace the placeholder Price IDs with YOUR actual Price IDs from Stripe!

```sql
-- Update Premium Monthly Plan
UPDATE pricing_plans 
SET stripe_price_id = 'price_YOUR_NEW_MONTHLY_PRICE_ID_HERE'
WHERE plan_type = 'premium' 
  AND billing_interval = 'month';

-- Update Premium Annual Plan  
UPDATE pricing_plans 
SET stripe_price_id = 'price_YOUR_NEW_ANNUAL_PRICE_ID_HERE'
WHERE plan_type = 'premium' 
  AND billing_interval = 'year';

-- Update Lifetime Plan
UPDATE pricing_plans 
SET stripe_price_id = 'price_YOUR_NEW_LIFETIME_PRICE_ID_HERE'
WHERE plan_type = 'lifetime' 
  AND billing_interval = 'one_time';

-- Verify the updates
SELECT 
  plan_type,
  billing_interval,
  price,
  currency,
  stripe_price_id,
  is_active
FROM pricing_plans
ORDER BY 
  CASE 
    WHEN billing_interval = 'month' THEN 1
    WHEN billing_interval = 'year' THEN 2
    WHEN billing_interval = 'one_time' THEN 3
  END;
```

### Step 3: Verify Configuration

After updating the database:

1. Go to Admin Dashboard → Billing tab
2. Check that all 3 plans show the new Stripe Price IDs
3. Click "Test Checkout" for each plan to verify they work
4. Use Stripe test card: `4242 4242 4242 4242` (any future date, any CVC)

### Step 4: Set Up Webhook (CRITICAL)

Your webhook processes successful payments and updates user plans. Configure it:

1. Go to Stripe Dashboard: https://dashboard.stripe.com/webhooks
2. Click "Add endpoint"
3. Endpoint URL: `https://YOUR_DOMAIN/api/billing/webhook`
4. Select events to listen to:
   - `checkout.session.completed`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.paid`
   - `invoice.payment_failed`
5. Copy the **Webhook Signing Secret** (starts with `whsec_...`)
6. Update your environment variable:
   ```
   STRIPE_WEBHOOK_SECRET=whsec_YOUR_NEW_WEBHOOK_SECRET
   ```
7. Restart your server

## Verification Checklist

- [ ] Created 3 products in NEW Stripe account
- [ ] Copied all 3 Price IDs
- [ ] Updated database with new Price IDs using SQL above
- [ ] Verified Price IDs show correctly in Admin Dashboard
- [ ] Tested checkout with Stripe test card
- [ ] Configured webhook endpoint in Stripe
- [ ] Updated STRIPE_WEBHOOK_SECRET environment variable
- [ ] Restarted server after webhook secret update
- [ ] Tested full payment flow (checkout → payment → redirect → plan upgrade)

## Troubleshooting

### "Invalid price ID" error
- Double-check you copied the Price ID correctly from Stripe Dashboard
- Make sure you're using the Price ID from your NEW Stripe account
- Verify the Price ID starts with `price_` not `prod_`

### Webhook not working
- Check webhook logs in Stripe Dashboard
- Verify STRIPE_WEBHOOK_SECRET is correct
- Make sure your domain is accessible from internet (webhooks won't work on localhost)
- Check webhook endpoint responds to POST requests

### User plan not updating after payment
- Check Supabase logs for webhook processing errors
- Verify webhook events are being received (check Stripe Dashboard → Webhooks → Logs)
- Check that user_id is properly set in checkout session metadata

## Current Configuration

**Current Prices (as of this documentation):**
- Premium Monthly: $29 CAD/month
- Premium Annual: $199 CAD/year  
- Lifetime: $399 CAD one-time

**Current Database Price IDs (OLD - need updating):**
- Monthly: price_1SVhuqHvDMogflEtxt1fBZ7i
- Annual: price_1SVhVRHvDMogflEt6y0lZvFY
- Lifetime: price_1SVhQPHvDMogflEtJmvkOtU6

Replace these with your NEW Price IDs after creating products in Stripe!
