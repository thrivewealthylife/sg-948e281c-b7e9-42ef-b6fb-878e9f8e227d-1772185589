
-- ============================================================================
-- MIGRATE TWL AI CONTENT - PRODUCTION READY (SMART FOREIGN KEY HANDLING)
-- ============================================================================
-- ✅ Works with existing pillar IDs
-- ✅ No hardcoded UUIDs for foreign keys
-- ✅ Automatically maps to your current pillars
-- ============================================================================

-- ============================================================================
-- STEP 1: VERIFY EXISTING PILLARS
-- ============================================================================
-- First, let's see what pillars you already have
SELECT 
  'EXISTING PILLARS:' as status,
  id,
  name,
  slug,
  order_index
FROM pillars
ORDER BY order_index;

-- ============================================================================
-- STEP 2: CREATE TEMPORARY MAPPING TABLE
-- ============================================================================
-- Create a temporary table to map pillar names to their actual IDs
CREATE TEMP TABLE pillar_id_map AS
SELECT 
  name,
  id
FROM pillars;

-- Verify the mapping
SELECT 'PILLAR ID MAPPING:' as status, * FROM pillar_id_map ORDER BY name;

-- ============================================================================
-- STEP 3: COURSES (Using actual pillar IDs)
-- ============================================================================
-- Delete old courses to start fresh (optional - comment out if you want to keep existing)
-- DELETE FROM courses;

-- Insert courses using actual pillar IDs from the mapping
INSERT INTO courses (
  id,
  pillar_id,
  title,
  description,
  cover_image,
  total_duration_minutes,
  order_index,
  is_published,
  created_at,
  updated_at
)
SELECT
  gen_random_uuid(),
  p.id,
  CASE p.name
    WHEN 'Master Your Mind' THEN 'Master Your Mind Course'
    WHEN 'Energy Mastery' THEN 'Energy Mastery Course'
    WHEN 'Emotional Liberation' THEN 'Emotional Liberation Course'
    WHEN 'Belief Transformation' THEN 'Belief Transformation Course'
    WHEN 'Vibrational Alignment' THEN 'Vibrational Alignment Course'
    WHEN 'Manifestation Mastery' THEN 'Manifestation Mastery Course'
  END,
  CASE p.name
    WHEN 'Master Your Mind' THEN 'Learn to control your thoughts and unlock your potential through proven mind mastery techniques.'
    WHEN 'Energy Mastery' THEN 'Optimize your energy for peak performance with advanced energy management strategies.'
    WHEN 'Emotional Liberation' THEN 'Free yourself from limiting emotions and embrace your emotional power.'
    WHEN 'Belief Transformation' THEN 'Reprogram your subconscious beliefs for lasting transformation and success.'
    WHEN 'Vibrational Alignment' THEN 'Align your frequency with your desires through vibrational mastery.'
    WHEN 'Manifestation Mastery' THEN 'Master the art of manifestation and create your desired reality.'
  END,
  CASE p.name
    WHEN 'Master Your Mind' THEN '/1._Master_Your_Mind.webp'
    WHEN 'Energy Mastery' THEN '/2._Align_with_Opportunity.webp'
    WHEN 'Emotional Liberation' THEN '/3._Emotional_Liberation.webp'
    WHEN 'Belief Transformation' THEN '/4._Belief_System_Reprogramming.webp'
    WHEN 'Vibrational Alignment' THEN '/5._Vibrational_Alignment.webp'
    WHEN 'Manifestation Mastery' THEN '/6._Quantum_Manifestation.webp'
  END,
  315,
  p.order_index,
  true,
  NOW(),
  NOW()
FROM pillars p
WHERE NOT EXISTS (
  SELECT 1 FROM courses c WHERE c.pillar_id = p.id
);

-- Verify courses
SELECT 'STEP 3 COMPLETE - Courses:' as status, COUNT(*) as count FROM courses;

-- ============================================================================
-- STEP 4: AFFIRMATIONS (Using actual pillar IDs)
-- ============================================================================
-- Delete old affirmations to start fresh (optional)
-- DELETE FROM affirmation_library;

-- Insert affirmations using actual pillar IDs
INSERT INTO affirmation_library (
  id,
  title,
  content,
  category,
  pillar_id,
  is_active,
  display_order,
  created_at,
  updated_at
)
SELECT
  gen_random_uuid(),
  'Love & Self-Worth',
  'I am worthy of love and respect. I embrace my authentic self with compassion and grace. My heart is open to giving and receiving love freely.',
  'self-love',
  p.id,
  true,
  1,
  NOW(),
  NOW()
FROM pillars p
WHERE p.name = 'Emotional Liberation'
  AND NOT EXISTS (
    SELECT 1 FROM affirmation_library a 
    WHERE a.pillar_id = p.id AND a.title = 'Love & Self-Worth'
  )
UNION ALL
SELECT
  gen_random_uuid(),
  'Success & Abundance',
  'I attract success and abundance effortlessly. Opportunities flow to me naturally. I am aligned with the frequency of prosperity and wealth.',
  'abundance',
  p.id,
  true,
  2,
  NOW(),
  NOW()
FROM pillars p
WHERE p.name = 'Vibrational Alignment'
  AND NOT EXISTS (
    SELECT 1 FROM affirmation_library a 
    WHERE a.pillar_id = p.id AND a.title = 'Success & Abundance'
  )
UNION ALL
SELECT
  gen_random_uuid(),
  'Health & Vitality',
  'My body is strong, healthy, and vibrant. I nurture my wellbeing with every choice. Vitality flows through every cell of my being.',
  'health',
  p.id,
  true,
  3,
  NOW(),
  NOW()
FROM pillars p
WHERE p.name = 'Energy Mastery'
  AND NOT EXISTS (
    SELECT 1 FROM affirmation_library a 
    WHERE a.pillar_id = p.id AND a.title = 'Health & Vitality'
  )
UNION ALL
SELECT
  gen_random_uuid(),
  'Confidence & Power',
  'I am confident and capable in all I do. I trust in my abilities and inner wisdom. My power comes from within and radiates outward.',
  'confidence',
  p.id,
  true,
  4,
  NOW(),
  NOW()
FROM pillars p
WHERE p.name = 'Master Your Mind'
  AND NOT EXISTS (
    SELECT 1 FROM affirmation_library a 
    WHERE a.pillar_id = p.id AND a.title = 'Confidence & Power'
  )
UNION ALL
SELECT
  gen_random_uuid(),
  'Peace & Calm',
  'I am at peace with myself and the world. Tranquility flows through me like a gentle stream. I choose calm in every moment.',
  'peace',
  p.id,
  true,
  5,
  NOW(),
  NOW()
FROM pillars p
WHERE p.name = 'Emotional Liberation'
  AND NOT EXISTS (
    SELECT 1 FROM affirmation_library a 
    WHERE a.pillar_id = p.id AND a.title = 'Peace & Calm'
  )
UNION ALL
SELECT
  gen_random_uuid(),
  'Gratitude & Joy',
  'I am grateful for all the blessings in my life. Joy fills my heart each day. I celebrate the abundance that surrounds me.',
  'gratitude',
  p.id,
  true,
  6,
  NOW(),
  NOW()
FROM pillars p
WHERE p.name = 'Manifestation Mastery'
  AND NOT EXISTS (
    SELECT 1 FROM affirmation_library a 
    WHERE a.pillar_id = p.id AND a.title = 'Gratitude & Joy'
  );

-- Verify affirmations
SELECT 'STEP 4 COMPLETE - Affirmations:' as status, COUNT(*) as count FROM affirmation_library;

-- ============================================================================
-- STEP 5: GRATITUDE PROMPTS (Using actual pillar IDs)
-- ============================================================================
INSERT INTO gratitude_library (
  id,
  prompt,
  category,
  pillar_id,
  is_active,
  display_order,
  created_at,
  updated_at
)
SELECT
  gen_random_uuid(),
  'What made you smile today?',
  'daily',
  p.id,
  true,
  1,
  NOW(),
  NOW()
FROM pillars p
WHERE p.name = 'Emotional Liberation'
  AND NOT EXISTS (
    SELECT 1 FROM gratitude_library g 
    WHERE g.pillar_id = p.id AND g.prompt = 'What made you smile today?'
  )
UNION ALL
SELECT
  gen_random_uuid(),
  'Who are you grateful for and why?',
  'relationships',
  p.id,
  true,
  2,
  NOW(),
  NOW()
FROM pillars p
WHERE p.name = 'Emotional Liberation'
  AND NOT EXISTS (
    SELECT 1 FROM gratitude_library g 
    WHERE g.pillar_id = p.id AND g.prompt = 'Who are you grateful for and why?'
  )
UNION ALL
SELECT
  gen_random_uuid(),
  'What challenge taught you something valuable?',
  'growth',
  p.id,
  true,
  3,
  NOW(),
  NOW()
FROM pillars p
WHERE p.name = 'Belief Transformation'
  AND NOT EXISTS (
    SELECT 1 FROM gratitude_library g 
    WHERE g.pillar_id = p.id AND g.prompt = 'What challenge taught you something valuable?'
  )
UNION ALL
SELECT
  gen_random_uuid(),
  'What abundance do you see in your life?',
  'abundance',
  p.id,
  true,
  4,
  NOW(),
  NOW()
FROM pillars p
WHERE p.name = 'Vibrational Alignment'
  AND NOT EXISTS (
    SELECT 1 FROM gratitude_library g 
    WHERE g.pillar_id = p.id AND g.prompt = 'What abundance do you see in your life?'
  );

-- Verify gratitude prompts
SELECT 'STEP 5 COMPLETE - Gratitude:' as status, COUNT(*) as count FROM gratitude_library;

-- ============================================================================
-- STEP 6: MEDITATIONS (Using actual pillar IDs)
-- ============================================================================
INSERT INTO meditation_library (
  id,
  title,
  description,
  duration,
  category,
  pillar_id,
  is_active,
  display_order,
  created_at,
  updated_at
)
SELECT
  gen_random_uuid(),
  'Beginner Mindfulness',
  'A simple meditation to get started on your journey to inner peace and clarity.',
  '5 minutes',
  'beginner',
  p.id,
  true,
  1,
  NOW(),
  NOW()
FROM pillars p
WHERE p.name = 'Master Your Mind'
  AND NOT EXISTS (
    SELECT 1 FROM meditation_library m 
    WHERE m.pillar_id = p.id AND m.title = 'Beginner Mindfulness'
  )
UNION ALL
SELECT
  gen_random_uuid(),
  'Stress Relief Meditation',
  'Release tension and find calm with this guided stress relief practice.',
  '10 minutes',
  'stress',
  p.id,
  true,
  2,
  NOW(),
  NOW()
FROM pillars p
WHERE p.name = 'Emotional Liberation'
  AND NOT EXISTS (
    SELECT 1 FROM meditation_library m 
    WHERE m.pillar_id = p.id AND m.title = 'Stress Relief Meditation'
  )
UNION ALL
SELECT
  gen_random_uuid(),
  'Deep Relaxation Journey',
  'Enter a state of profound peace and deep relaxation with this extended meditation.',
  '15 minutes',
  'relaxation',
  p.id,
  true,
  3,
  NOW(),
  NOW()
FROM pillars p
WHERE p.name = 'Vibrational Alignment'
  AND NOT EXISTS (
    SELECT 1 FROM meditation_library m 
    WHERE m.pillar_id = p.id AND m.title = 'Deep Relaxation Journey'
  );

-- Verify meditations
SELECT 'STEP 6 COMPLETE - Meditations:' as status, COUNT(*) as count FROM meditation_library;

-- ============================================================================
-- STEP 7: LAUNCH COUPON (100% off for 30 days)
-- ============================================================================
INSERT INTO coupons (
  id,
  code,
  discount_type,
  discount_value,
  is_active,
  valid_from,
  expires_at,
  max_uses,
  used_count,
  created_at,
  updated_at
)
VALUES
  (
    gen_random_uuid(),
    'LAUNCH100',
    'percent',
    100,
    true,
    NOW(),
    NOW() + INTERVAL '30 days',
    100,
    0,
    NOW(),
    NOW()
  )
ON CONFLICT (code) DO UPDATE SET
  discount_value = EXCLUDED.discount_value,
  is_active = EXCLUDED.is_active,
  valid_from = EXCLUDED.valid_from,
  expires_at = EXCLUDED.expires_at,
  max_uses = EXCLUDED.max_uses,
  updated_at = NOW();

-- Verify coupon
SELECT 'STEP 7 COMPLETE - Coupons:' as status, COUNT(*) as count FROM coupons WHERE is_active = true;

-- ============================================================================
-- FINAL VERIFICATION REPORT
-- ============================================================================
SELECT '=== MIGRATION COMPLETE ===' as status;

SELECT 
  'Pillars' as content_type,
  COUNT(*) as total_records
FROM pillars
UNION ALL
SELECT 
  'Courses' as content_type,
  COUNT(*) as total_records
FROM courses
UNION ALL
SELECT 
  'Affirmations' as content_type,
  COUNT(*) as total_records
FROM affirmation_library
UNION ALL
SELECT 
  'Gratitude Prompts' as content_type,
  COUNT(*) as total_records
FROM gratitude_library
UNION ALL
SELECT 
  'Meditations' as content_type,
  COUNT(*) as total_records
FROM meditation_library
UNION ALL
SELECT 
  'Active Coupons' as content_type,
  COUNT(*) as total_records
FROM coupons
WHERE is_active = true;

-- Show detailed content by pillar
SELECT 
  p.name as pillar_name,
  COUNT(DISTINCT c.id) as courses,
  COUNT(DISTINCT a.id) as affirmations,
  COUNT(DISTINCT g.id) as gratitude_prompts,
  COUNT(DISTINCT m.id) as meditations
FROM pillars p
LEFT JOIN courses c ON c.pillar_id = p.id
LEFT JOIN affirmation_library a ON a.pillar_id = p.id
LEFT JOIN gratitude_library g ON g.pillar_id = p.id
LEFT JOIN meditation_library m ON m.pillar_id = p.id
GROUP BY p.name, p.order_index
ORDER BY p.order_index;

-- ============================================================================
-- EXPECTED RESULTS:
-- ============================================================================
-- ✅ Pillars: 6 records (existing)
-- ✅ Courses: 6 records (1 per pillar)
-- ✅ Affirmations: 6 records
-- ✅ Gratitude: 4 records
-- ✅ Meditations: 3 records
-- ✅ Coupons: 1 active (LAUNCH100)
-- ============================================================================
