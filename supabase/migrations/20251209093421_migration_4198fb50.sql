-- Step 3: Now we can safely remove context and add unique constraint
-- Remove existing constraints if any
DO $$
BEGIN
  ALTER TABLE voice_configurations 
    DROP CONSTRAINT IF EXISTS voice_configurations_language_context_gender_key;
EXCEPTION
  WHEN undefined_object THEN NULL;
END $$;

-- Add new unique constraint
ALTER TABLE voice_configurations 
  ADD CONSTRAINT voice_configurations_language_gender_key 
  UNIQUE (language, gender);

-- Make context nullable (soft deprecation)
ALTER TABLE voice_configurations 
  ALTER COLUMN context DROP NOT NULL;