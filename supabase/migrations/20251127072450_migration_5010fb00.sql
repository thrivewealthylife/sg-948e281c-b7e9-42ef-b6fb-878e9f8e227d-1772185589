ALTER TABLE profiles
ADD COLUMN subscription_type TEXT DEFAULT 'free',
ADD COLUMN subscription_status TEXT DEFAULT 'inactive';

COMMENT ON COLUMN profiles.subscription_type IS 'The type of subscription the user has (e.g., free, monthly, yearly, lifetime)';
COMMENT ON COLUMN profiles.subscription_status IS 'The current status of the subscription (e.g., active, inactive, trialing, past_due)';