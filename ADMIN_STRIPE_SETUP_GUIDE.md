# Admin Guide: Complete Stripe Billing Setup

## Quick Reference

**Your Stripe Dashboard**: https://dashboard.stripe.com

**Current Status**:
- ✅ Stripe API keys configured in environment
- ✅ Database pricing structure created
- ⚠️ Price IDs need updating (old Stripe account)
- ⚠️ Webhook needs configuration

## Step-by-Step Setup

### 1. Create Products in Stripe Dashboard

Go to: https://dashboard.stripe.com/products → Click "Add product"

#### Premium Monthly Subscription
```
Name: Thrive Wealthy Life - Premium Monthly
Description: Monthly subscription with full access to all features
Price: $29.00 CAD
Billing: Recurring monthly
```
**Copy the Price ID** (looks like: `price_abc123xyz...`)

#### Premium Annual Subscription  
```
Name: Thrive Wealthy Life - Premium Annual
Description: Annual subscription (save vs monthly)
Price: $199.00 CAD
Billing: Recurring yearly
```
**Copy the Price ID**

#### Lifetime Access
```
Name: Thrive Wealthy Life - Lifetime
Description: One-time payment for lifetime access
Price: $399.00 CAD
Billing: One-time payment
```
**Copy the Price ID**

### 2. Update Database in Admin Panel

**Option A: Use Admin Dashboard UI** (Easiest)
1. Go to `/admin` → Billing tab
2. Scroll to "Membership Pricing" section
3. For each plan (Monthly, Annual, Lifetime):
   - Paste your new Stripe Price ID in the "Stripe Price ID" field
   - Click "Save" button
4. Test with "Test Checkout" buttons

**Option B: Use SQL Query** (Advanced)
1. Go to Softgen: Open Database tab
2. Run this query (replace with YOUR Price IDs):

```sql
-- Update all 3 plans at once
UPDATE pricing_plans 
SET stripe_price_id = 'price_YOUR_MONTHLY_ID'
WHERE plan_type = 'premium' AND billing_interval = 'month';

UPDATE pricing_plans 
SET stripe_price_id = 'price_YOUR_ANNUAL_ID'
WHERE plan_type = 'premium' AND billing_interval = 'year';

UPDATE pricing_plans 
SET stripe_price_id = 'price_YOUR_LIFETIME_ID'
WHERE plan_type = 'lifetime' AND billing_interval = 'one_time';

-- Verify
SELECT plan_type, billing_interval, price, stripe_price_id 
FROM pricing_plans;
```

### 3. Configure Stripe Webhook

**Why needed**: Webhooks update user plans after successful payment

1. Go to: https://dashboard.stripe.com/webhooks
2. Click "+ Add endpoint"
3. Enter webhook URL:
   ```
   https://YOUR_PRODUCTION_DOMAIN/api/billing/webhook
   ```
4. Select these events:
   - ✅ `checkout.session.completed` (CRITICAL)
   - ✅ `customer.subscription.created`
   - ✅ `customer.subscription.updated`  
   - ✅ `customer.subscription.deleted`
   - ✅ `invoice.paid`
   - ✅ `invoice.payment_failed`

5. Click "Add endpoint"
6. Copy the **Webhook Signing Secret** (starts with `whsec_...`)
7. Update environment variable in Softgen:
   - Go to Settings → Environment tab
   - Find or add: `STRIPE_WEBHOOK_SECRET=whsec_...`
   - Click "Restart Server"

### 4. Test the Complete Flow

**Test Mode** (Safe testing):
1. In Admin Dashboard → Billing, enable "Test Mode"
2. Use test Price IDs from Stripe test mode
3. Test card: `4242 4242 4242 4242`
4. Verify checkout works and redirects properly

**Live Mode** (Real payments):
1. Disable "Test Mode" in Admin Dashboard
2. Verify all 3 live Price IDs are configured
3. Test with a real card (will create actual charge)
4. Check Stripe Dashboard for successful payment
5. Verify user plan upgraded in database

### 5. Monitor & Troubleshoot

**Check Webhook Health:**
- Stripe Dashboard → Webhooks → Your endpoint
- View recent attempts and responses
- Should see successful 200 responses

**Check Payment Processing:**
- Stripe Dashboard → Payments
- View successful charges
- Check customer details

**Check User Plan Updates:**
- Admin Dashboard → Users tab
- Verify user's plan badge shows "premium" or "lifetime"
- Check profiles table in database

## Common Issues

### "Price not found" Error
**Cause**: Price ID doesn't exist in your Stripe account
**Fix**: Verify you copied the correct Price ID from YOUR Stripe Dashboard

### Checkout Page Doesn't Load
**Cause**: Invalid Stripe API keys
**Fix**: Check STRIPE_SECRET_KEY is from the correct Stripe account

### Payment Succeeds But Plan Doesn't Upgrade
**Cause**: Webhook not configured or failing
**Fix**: 
1. Check webhook endpoint is receiving events
2. Verify STRIPE_WEBHOOK_SECRET matches Stripe Dashboard
3. Check Supabase logs for errors

### Test Mode Not Working
**Cause**: Using live Price IDs in test mode
**Fix**: Create separate test products in Stripe test mode

## Pricing Management

### Update Prices
1. Create new price in Stripe (don't delete old one)
2. Copy new Price ID
3. Update pricing_plans table with new stripe_price_id
4. Old subscriptions continue with old price
5. New subscriptions use new price

### Add New Plan
1. Create product in Stripe
2. Add to pricing_plans table:
```sql
INSERT INTO pricing_plans (
  plan_type, billing_interval, price, 
  currency, stripe_price_id, is_active
) VALUES (
  'vip', 'month', 99.00,
  'CAD', 'price_NEW_PLAN_ID', true
);
```

## Security Checklist

- [ ] STRIPE_SECRET_KEY kept secret (never exposed to frontend)
- [ ] STRIPE_WEBHOOK_SECRET configured correctly
- [ ] Webhook endpoint validates signatures
- [ ] Test mode used for all testing (no real charges)
- [ ] Live mode only enabled when ready for production
- [ ] Database pricing matches Stripe Dashboard prices

## Support Resources

- **Stripe Documentation**: https://stripe.com/docs
- **Webhook Testing**: Use Stripe CLI for local testing
- **Dashboard**: Monitor all payments and subscriptions
- **Test Cards**: https://stripe.com/docs/testing

---

**Last Updated**: Check UPDATE_STRIPE_PRICING.md for current configuration
