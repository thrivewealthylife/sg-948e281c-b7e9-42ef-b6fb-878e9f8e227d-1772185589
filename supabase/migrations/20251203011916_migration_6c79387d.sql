-- Add payment_link_url column to pricing_plans table
ALTER TABLE pricing_plans 
ADD COLUMN IF NOT EXISTS payment_link_url TEXT;

-- Add comment explaining the column
COMMENT ON COLUMN pricing_plans.payment_link_url IS 'Stripe Payment Link URL - when set, the Buy Now button will redirect directly to this Stripe-hosted payment page instead of creating a checkout session';

-- Verify the change
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'pricing_plans'
  AND column_name = 'payment_link_url';