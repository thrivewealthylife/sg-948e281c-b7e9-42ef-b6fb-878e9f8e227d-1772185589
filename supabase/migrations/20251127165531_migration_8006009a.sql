-- ============================================================================
-- CREATE pricing_plans TABLE (if it doesn't exist)
-- ============================================================================

-- Create the table if it doesn't exist
CREATE TABLE IF NOT EXISTS pricing_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_type TEXT NOT NULL,
  billing_interval TEXT NOT NULL,
  price NUMERIC(10, 2) NOT NULL,
  currency TEXT DEFAULT 'CAD',
  stripe_price_id TEXT,
  is_active BOOLEAN DEFAULT true,
  features JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Ensure unique combination of plan_type and billing_interval
  UNIQUE(plan_type, billing_interval)
);

-- Enable RLS
ALTER TABLE pricing_plans ENABLE ROW LEVEL SECURITY;

-- Create policy to allow anyone to read pricing plans
CREATE POLICY "Anyone can view pricing plans" 
  ON pricing_plans 
  FOR SELECT 
  USING (true);

-- Create policy to allow admins to manage pricing plans
CREATE POLICY "Admins can manage pricing plans" 
  ON pricing_plans 
  FOR ALL 
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role = 'admin'
    )
  );

-- ============================================================================
-- INSERT OR UPDATE pricing plans with Canadian pricing
-- ============================================================================

-- Insert Monthly Plan (or update if exists)
INSERT INTO pricing_plans (plan_type, billing_interval, price, currency, stripe_price_id, is_active, features)
VALUES (
  'premium',
  'month',
  29.00,
  'CAD',
  'price_1SVhuqHvDMogflEtxt1fBZ7i',
  true,
  '[
    "Core libraries & daily rituals",
    "Personalized recommendations",
    "Progress tracking",
    "AI coach access"
  ]'::jsonb
)
ON CONFLICT (plan_type, billing_interval) 
DO UPDATE SET
  price = EXCLUDED.price,
  currency = EXCLUDED.currency,
  stripe_price_id = EXCLUDED.stripe_price_id,
  is_active = EXCLUDED.is_active,
  features = EXCLUDED.features,
  updated_at = NOW();

-- Insert Yearly Plan (or update if exists)
INSERT INTO pricing_plans (plan_type, billing_interval, price, currency, stripe_price_id, is_active, features)
VALUES (
  'premium',
  'year',
  199.00,
  'CAD',
  'price_1SVhVRHvDMogflEt6y0lZvFY',
  true,
  '[
    "Everything in Monthly",
    "Priority updates and content drops",
    "Exclusive seasonal programs",
    "Advanced AI features"
  ]'::jsonb
)
ON CONFLICT (plan_type, billing_interval) 
DO UPDATE SET
  price = EXCLUDED.price,
  currency = EXCLUDED.currency,
  stripe_price_id = EXCLUDED.stripe_price_id,
  is_active = EXCLUDED.is_active,
  features = EXCLUDED.features,
  updated_at = NOW();

-- Insert Lifetime Plan (or update if exists)
INSERT INTO pricing_plans (plan_type, billing_interval, price, currency, stripe_price_id, is_active, features)
VALUES (
  'premium',
  'one_time',
  399.00,
  'CAD',
  'price_1SVhQPHvDMogflEtJmvkOtU6',
  true,
  '[
    "All current & future content",
    "No recurring fees",
    "Best long-term value",
    "Lifetime AI coach access"
  ]'::jsonb
)
ON CONFLICT (plan_type, billing_interval) 
DO UPDATE SET
  price = EXCLUDED.price,
  currency = EXCLUDED.currency,
  stripe_price_id = EXCLUDED.stripe_price_id,
  is_active = EXCLUDED.is_active,
  features = EXCLUDED.features,
  updated_at = NOW();

-- ============================================================================
-- VERIFICATION: Show all pricing plans
-- ============================================================================
SELECT 
  id,
  plan_type,
  billing_interval,
  price,
  currency,
  stripe_price_id,
  is_active,
  features,
  created_at,
  updated_at
FROM pricing_plans
WHERE plan_type = 'premium'
ORDER BY 
  CASE billing_interval
    WHEN 'month' THEN 1
    WHEN 'year' THEN 2
    WHEN 'one_time' THEN 3
  END;