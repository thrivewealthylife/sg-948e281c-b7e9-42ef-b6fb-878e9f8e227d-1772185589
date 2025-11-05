-- Add role column to profiles table if it doesn't exist
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'user';

-- Update the specific email to admin role and high plan
UPDATE profiles 
SET 
  role = 'admin',
  plan = 'high',
  updated_at = NOW()
WHERE email = 'maf@thrivewealthylife.com';

-- Show the updated record to confirm
SELECT id, email, role, plan, full_name, created_at 
FROM profiles 
WHERE email = 'maf@thrivewealthylife.com';