-- Step 1: Add missing description column to tts_context_settings
ALTER TABLE tts_context_settings 
ADD COLUMN IF NOT EXISTS description TEXT;

-- Step 2: Clean up duplicate voice configurations
-- We want to keep one voice per language+gender
-- Delete duplicates, keeping the most recently updated one or the one marked as default

-- Create a temporary table to identify duplicates
CREATE TEMP TABLE voice_duplicates AS
SELECT id
FROM (
  SELECT id,
         ROW_NUMBER() OVER (
           PARTITION BY language, gender 
           ORDER BY is_default DESC, updated_at DESC
         ) as r_num
  FROM voice_configurations
) t
WHERE t.r_num > 1;

-- Delete the duplicates
DELETE FROM voice_configurations
WHERE id IN (SELECT id FROM voice_duplicates);

-- Drop the temp table
DROP TABLE voice_duplicates;