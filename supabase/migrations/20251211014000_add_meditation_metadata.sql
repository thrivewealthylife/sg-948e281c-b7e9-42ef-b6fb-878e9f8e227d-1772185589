-- Add metadata column to meditation_library table if it doesn't exist
ALTER TABLE meditation_library 
ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}';

-- Create GIN indexes for fast JSONB filtering
CREATE INDEX IF NOT EXISTS idx_meditation_time_of_day 
ON meditation_library USING GIN ((metadata->'timeOfDay'));

CREATE INDEX IF NOT EXISTS idx_meditation_helps_with 
ON meditation_library USING GIN ((metadata->'helps_with'));

CREATE INDEX IF NOT EXISTS idx_meditation_best_for_moods 
ON meditation_library USING GIN ((metadata->'best_for_moods'));

-- Add comment to explain metadata structure
COMMENT ON COLUMN meditation_library.metadata IS 
'Smart filtering metadata for personalized recommendations:
{
  "timeOfDay": ["morning"|"afternoon"|"evening"|"night"|"anytime"],
  "helps_with": ["stress-relief"|"anxiety"|"confidence"|"self-love"|"healing"|"sleep"|"energy"|"focus"|"relaxation"|"grief"|"forgiveness"|"gratitude"|"motivation"],
  "best_for_moods": ["stressed"|"anxious"|"sad"|"tired"|"overwhelmed"|"angry"|"peaceful"|"neutral"|"energetic"],
  "intensity": "gentle"|"moderate"|"deep",
  "energyEffect": "calming"|"neutral"|"energizing"
}';

-- Example: Populate some sample metadata
-- You can customize these based on your actual meditations

-- Morning energy meditations
UPDATE meditation_library
SET metadata = jsonb_build_object(
  'timeOfDay', array['morning', 'afternoon']::text[],
  'helps_with', array['energy', 'focus', 'motivation']::text[],
  'best_for_moods', array['tired', 'neutral', 'peaceful']::text[],
  'intensity', 'moderate',
  'energyEffect', 'energizing'
)
WHERE (title ILIKE '%morning%' OR title ILIKE '%energy%' OR title ILIKE '%awaken%')
AND metadata = '{}'::jsonb;

-- Sleep meditations
UPDATE meditation_library
SET metadata = jsonb_build_object(
  'timeOfDay', array['evening', 'night']::text[],
  'helps_with', array['sleep', 'relaxation']::text[],
  'best_for_moods', array['tired', 'stressed', 'anxious']::text[],
  'intensity', 'gentle',
  'energyEffect', 'calming'
)
WHERE (title ILIKE '%sleep%' OR title ILIKE '%bedtime%' OR title ILIKE '%rest%')
AND metadata = '{}'::jsonb;

-- Stress relief meditations
UPDATE meditation_library
SET metadata = jsonb_build_object(
  'timeOfDay', array['anytime']::text[],
  'helps_with', array['stress-relief', 'relaxation', 'anxiety']::text[],
  'best_for_moods', array['stressed', 'overwhelmed', 'anxious']::text[],
  'intensity', 'moderate',
  'energyEffect', 'calming'
)
WHERE (title ILIKE '%stress%' OR title ILIKE '%calm%' OR title ILIKE '%peace%')
AND metadata = '{}'::jsonb;

-- Confidence boost meditations
UPDATE meditation_library
SET metadata = jsonb_build_object(
  'timeOfDay', array['morning', 'afternoon']::text[],
  'helps_with', array['confidence', 'self-love', 'motivation']::text[],
  'best_for_moods', array['neutral', 'peaceful']::text[],
  'intensity', 'moderate',
  'energyEffect', 'energizing'
)
WHERE (title ILIKE '%confidence%' OR title ILIKE '%power%' OR title ILIKE '%strength%')
AND metadata = '{}'::jsonb;

-- Anxiety relief meditations
UPDATE meditation_library
SET metadata = jsonb_build_object(
  'timeOfDay', array['anytime']::text[],
  'helps_with', array['anxiety', 'stress-relief', 'relaxation']::text[],
  'best_for_moods', array['anxious', 'nervous', 'worried']::text[],
  'intensity', 'gentle',
  'energyEffect', 'calming'
)
WHERE (title ILIKE '%anxiety%' OR title ILIKE '%breath%' OR title ILIKE '%ground%')
AND metadata = '{}'::jsonb;

-- General meditation (catch-all for any remaining)
UPDATE meditation_library
SET metadata = jsonb_build_object(
  'timeOfDay', array['anytime']::text[],
  'helps_with', array['relaxation', 'focus']::text[],
  'best_for_moods', array['neutral', 'peaceful']::text[],
  'intensity', 'moderate',
  'energyEffect', 'neutral'
)
WHERE metadata = '{}'::jsonb;