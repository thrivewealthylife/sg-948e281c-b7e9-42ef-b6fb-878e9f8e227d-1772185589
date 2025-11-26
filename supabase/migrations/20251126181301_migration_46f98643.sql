-- Create oauth_clients table to store registered OAuth client applications
CREATE TABLE IF NOT EXISTS oauth_clients (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id TEXT UNIQUE NOT NULL,
  client_secret TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  icon_url TEXT,
  website_url TEXT,
  redirect_uris TEXT[] NOT NULL,
  allowed_scopes TEXT[] DEFAULT ARRAY['read'],
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id),
  is_active BOOLEAN DEFAULT true
);

-- Create oauth_authorization_codes table to store temporary authorization codes
CREATE TABLE IF NOT EXISTS oauth_authorization_codes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code TEXT UNIQUE NOT NULL,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  client_id TEXT NOT NULL REFERENCES oauth_clients(client_id) ON DELETE CASCADE,
  redirect_uri TEXT NOT NULL,
  scope TEXT NOT NULL,
  code_challenge TEXT,
  code_challenge_method TEXT,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  used BOOLEAN DEFAULT false,
  used_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create oauth_access_tokens table to store issued access tokens
CREATE TABLE IF NOT EXISTS oauth_access_tokens (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  token TEXT UNIQUE NOT NULL,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  client_id TEXT NOT NULL REFERENCES oauth_clients(client_id) ON DELETE CASCADE,
  scope TEXT NOT NULL,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  revoked BOOLEAN DEFAULT false,
  revoked_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create oauth_refresh_tokens table to store refresh tokens
CREATE TABLE IF NOT EXISTS oauth_refresh_tokens (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  token TEXT UNIQUE NOT NULL,
  access_token_id UUID REFERENCES oauth_access_tokens(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  client_id TEXT NOT NULL REFERENCES oauth_clients(client_id) ON DELETE CASCADE,
  scope TEXT NOT NULL,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  revoked BOOLEAN DEFAULT false,
  revoked_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on all OAuth tables
ALTER TABLE oauth_clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE oauth_authorization_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE oauth_access_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE oauth_refresh_tokens ENABLE ROW LEVEL SECURITY;

-- RLS Policies for oauth_clients (public read, admin write)
CREATE POLICY "Anyone can view active OAuth clients" ON oauth_clients
  FOR SELECT USING (is_active = true);

CREATE POLICY "Admins can manage OAuth clients" ON oauth_clients
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role = 'admin'
    )
  );

-- RLS Policies for oauth_authorization_codes (users can view their own)
CREATE POLICY "Users can view their own authorization codes" ON oauth_authorization_codes
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "System can insert authorization codes" ON oauth_authorization_codes
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "System can update authorization codes" ON oauth_authorization_codes
  FOR UPDATE USING (true);

-- RLS Policies for oauth_access_tokens (users can view and revoke their own)
CREATE POLICY "Users can view their own access tokens" ON oauth_access_tokens
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "System can insert access tokens" ON oauth_access_tokens
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Users can revoke their own tokens" ON oauth_access_tokens
  FOR UPDATE USING (auth.uid() = user_id);

-- RLS Policies for oauth_refresh_tokens (users can view and revoke their own)
CREATE POLICY "Users can view their own refresh tokens" ON oauth_refresh_tokens
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "System can insert refresh tokens" ON oauth_refresh_tokens
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Users can revoke their own refresh tokens" ON oauth_refresh_tokens
  FOR UPDATE USING (auth.uid() = user_id);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_oauth_authorization_codes_code ON oauth_authorization_codes(code);
CREATE INDEX IF NOT EXISTS idx_oauth_authorization_codes_user_id ON oauth_authorization_codes(user_id);
CREATE INDEX IF NOT EXISTS idx_oauth_authorization_codes_expires_at ON oauth_authorization_codes(expires_at);

CREATE INDEX IF NOT EXISTS idx_oauth_access_tokens_token ON oauth_access_tokens(token);
CREATE INDEX IF NOT EXISTS idx_oauth_access_tokens_user_id ON oauth_access_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_oauth_access_tokens_expires_at ON oauth_access_tokens(expires_at);

CREATE INDEX IF NOT EXISTS idx_oauth_refresh_tokens_token ON oauth_refresh_tokens(token);
CREATE INDEX IF NOT EXISTS idx_oauth_refresh_tokens_user_id ON oauth_refresh_tokens(user_id);

-- Create function to clean up expired codes and tokens
CREATE OR REPLACE FUNCTION cleanup_expired_oauth_data()
RETURNS void AS $$
BEGIN
  -- Delete expired authorization codes
  DELETE FROM oauth_authorization_codes
  WHERE expires_at < NOW() AND used = false;
  
  -- Delete expired access tokens
  DELETE FROM oauth_access_tokens
  WHERE expires_at < NOW() AND revoked = false;
  
  -- Delete expired refresh tokens
  DELETE FROM oauth_refresh_tokens
  WHERE expires_at < NOW() AND revoked = false;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add comment to explain the tables
COMMENT ON TABLE oauth_clients IS 'Stores registered OAuth client applications that can request authorization';
COMMENT ON TABLE oauth_authorization_codes IS 'Temporary authorization codes issued during OAuth flow (10 min expiry)';
COMMENT ON TABLE oauth_access_tokens IS 'Access tokens for API access (typically 1 hour expiry)';
COMMENT ON TABLE oauth_refresh_tokens IS 'Refresh tokens for obtaining new access tokens (typically 30 days expiry)';