-- Create table to track Facebook data deletion requests
CREATE TABLE IF NOT EXISTS data_deletion_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  facebook_user_id TEXT NOT NULL,
  user_id UUID,
  confirmation_code TEXT UNIQUE NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  requested_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE data_deletion_requests ENABLE ROW LEVEL SECURITY;

-- Create policy for service role access only (no user access needed)
CREATE POLICY "Service role can manage deletion requests" 
  ON data_deletion_requests 
  FOR ALL 
  USING (auth.role() = 'service_role');

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_data_deletion_requests_confirmation_code 
  ON data_deletion_requests(confirmation_code);

CREATE INDEX IF NOT EXISTS idx_data_deletion_requests_facebook_user_id 
  ON data_deletion_requests(facebook_user_id);

-- Add comment
COMMENT ON TABLE data_deletion_requests IS 'Tracks Facebook data deletion requests for compliance';