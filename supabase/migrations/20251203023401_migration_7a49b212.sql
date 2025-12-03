ALTER TABLE pricing_plans
ADD COLUMN IF NOT EXISTS payment_link_url text;