-- Create pricing_plans table to store dynamic pricing configuration
CREATE TABLE IF NOT EXISTS pricing_plans (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  plan_type TEXT NOT NULL UNIQUE CHECK (plan_type IN ('premium', 'lifetime')),
  price DECIMAL(10,2) NOT NULL CHECK (price > 0),
  stripe_price_id TEXT,
  currency TEXT DEFAULT 'USD',
  billing_interval TEXT CHECK (billing_interval IN ('month', 'year', 'one_time')),
  is_active BOOLEAN DEFAULT true,
  features JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert default pricing plans
INSERT INTO pricing_plans (plan_type, price, billing_interval, stripe_price_id, features) VALUES
('premium', 9.99, 'month', '', '["Unlimited access to all content", "AI-powered coaching", "Priority support", "Custom themes"]'::jsonb),
('lifetime', 199.99, 'one_time', '', '["Everything in Premium", "Lifetime access", "Future updates included", "VIP community access"]'::jsonb)
ON CONFLICT (plan_type) DO NOTHING;

-- Enable RLS
ALTER TABLE pricing_plans ENABLE ROW LEVEL SECURITY;

-- Admin-only policies for pricing management
CREATE POLICY "Admins can view pricing plans" ON pricing_plans FOR SELECT 
  USING (EXISTS (
    SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
  ));

CREATE POLICY "Admins can update pricing plans" ON pricing_plans FOR UPDATE 
  USING (EXISTS (
    SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
  ));

CREATE POLICY "Everyone can view active pricing plans" ON pricing_plans FOR SELECT 
  USING (is_active = true);