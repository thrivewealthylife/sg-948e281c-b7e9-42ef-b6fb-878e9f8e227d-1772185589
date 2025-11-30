CREATE TABLE IF NOT EXISTS admins (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles (id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  notes TEXT,
  flags JSONB DEFAULT '{}'::jsonb,
  can_impersonate BOOLEAN DEFAULT FALSE,
  can_manage_billing BOOLEAN DEFAULT FALSE,
  can_manage_content BOOLEAN DEFAULT TRUE,
  UNIQUE (user_id)
);

ALTER TABLE admins ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can read their own admin row"
ON admins
FOR SELECT
USING (
  EXISTS (
    SELECT 1
    FROM profiles p
    WHERE p.id = admins.user_id
      AND p.id = auth.uid()
      AND LOWER(COALESCE(p.role, '')) IN ('admin', 'owner', 'superadmin')
  )
);

CREATE POLICY "Admins can insert their own admin row"
ON admins
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM profiles p
    WHERE p.id = auth.uid()
      AND LOWER(COALESCE(p.role, '')) IN ('admin', 'owner', 'superadmin')
  )
  AND user_id = auth.uid()
);

CREATE POLICY "Admins can update their own admin row"
ON admins
FOR UPDATE
USING (
  EXISTS (
    SELECT 1
    FROM profiles p
    WHERE p.id = admins.user_id
      AND p.id = auth.uid()
      AND LOWER(COALESCE(p.role, '')) IN ('admin', 'owner', 'superadmin')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM profiles p
    WHERE p.id = admins.user_id
      AND p.id = auth.uid()
      AND LOWER(COALESCE(p.role, '')) IN ('admin', 'owner', 'superadmin')
  )
);

CREATE POLICY "Admins can delete their own admin row"
ON admins
FOR DELETE
USING (
  EXISTS (
    SELECT 1
    FROM profiles p
    WHERE p.id = admins.user_id
      AND p.id = auth.uid()
      AND LOWER(COALESCE(p.role, '')) IN ('admin', 'owner', 'superadmin')
  )
);