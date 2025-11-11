-- Create table for Noem AI webhook configurations
CREATE TABLE IF NOT EXISTS noem_ai_webhooks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  endpoint_url TEXT NOT NULL,
  method TEXT NOT NULL DEFAULT 'POST',
  headers JSONB DEFAULT '{}'::jsonb,
  data_properties JSONB DEFAULT '[]'::jsonb,
  is_active BOOLEAN DEFAULT true,
  hide_function_log BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create table for webhook execution logs
CREATE TABLE IF NOT EXISTS noem_ai_webhook_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  webhook_id UUID REFERENCES noem_ai_webhooks(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  request_payload JSONB,
  response_payload JSONB,
  status_code INTEGER,
  success BOOLEAN,
  error_message TEXT,
  execution_time_ms INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE noem_ai_webhooks ENABLE ROW LEVEL SECURITY;
ALTER TABLE noem_ai_webhook_logs ENABLE ROW LEVEL SECURITY;

-- RLS policies for webhooks (admin only for now)
CREATE POLICY "Service role can manage webhooks" ON noem_ai_webhooks
  FOR ALL USING (auth.jwt() ->> 'role' = 'service_role');

-- RLS policies for logs (users can view their own logs)
CREATE POLICY "Users can view their webhook logs" ON noem_ai_webhook_logs
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Service role can manage webhook logs" ON noem_ai_webhook_logs
  FOR ALL USING (auth.jwt() ->> 'role' = 'service_role');

-- Create indexes for performance
CREATE INDEX idx_webhook_logs_user_id ON noem_ai_webhook_logs(user_id);
CREATE INDEX idx_webhook_logs_webhook_id ON noem_ai_webhook_logs(webhook_id);
CREATE INDEX idx_webhook_logs_created_at ON noem_ai_webhook_logs(created_at DESC);