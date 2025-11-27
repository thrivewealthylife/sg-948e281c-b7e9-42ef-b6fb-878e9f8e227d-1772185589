
-- ============================================================================
-- MIGRATE TWL AI CONTENT - PRODUCTION READY (CONFLICT-SAFE)
-- ============================================================================
-- ✅ Handles existing data gracefully
-- ✅ Updates existing records instead of failing
-- ✅ Schema verified against actual database
-- ============================================================================

-- ============================================================================
-- STEP 1: PILLARS (Core Foundation)
-- ============================================================================
-- Using name as the conflict key since it has a unique constraint
INSERT INTO pillars (
  id, 
  name, 
  slug, 
  description, 
  icon, 
  order_index, 
  total_levels, 
  created_at
)
VALUES
  (
    'b8a3c4d5-e6f7-8901-2345-67890abcdef0',
    'Master Your Mind',
    'master-your-mind',
    'Take control of your thoughts and unlock your true potential. Learn proven techniques to rewire your thinking patterns, overcome mental blocks, and develop unshakeable focus.',
    'Brain',
    1,
    10,
    NOW()
  ),
  (
    'b8a3c4d5-e6f7-8901-2345-67890abcdef1',
    'Energy Mastery',
    'energy-mastery',
    'Harness your vital energy for peak performance. Discover how to optimize your physical, mental, and spiritual energy levels for sustained success and vitality.',
    'Zap',
    2,
    10,
    NOW()
  ),
  (
    'b8a3c4d5-e6f7-8901-2345-67890abcdef2',
    'Emotional Liberation',
    'emotional-liberation',
    'Free yourself from limiting emotions and embrace your power. Learn to process, release, and transform emotional patterns that have held you back.',
    'Heart',
    3,
    10,
    NOW()
  ),
  (
    'b8a3c4d5-e6f7-8901-2345-67890abcdef3',
    'Belief Transformation',
    'belief-transformation',
    'Reprogram your subconscious beliefs for lasting change. Identify and replace limiting beliefs with empowering ones that align with your highest potential.',
    'Lightbulb',
    4,
    10,
    NOW()
  ),
  (
    'b8a3c4d5-e6f7-8901-2345-67890abcdef4',
    'Vibrational Alignment',
    'vibrational-alignment',
    'Align your frequency with your desires. Master the art of raising your vibration to match the reality you want to create.',
    'Radio',
    5,
    10,
    NOW()
  ),
  (
    'b8a3c4d5-e6f7-8901-2345-67890abcdef5',
    'Manifestation Mastery',
    'manifestation-mastery',
    'Master the art of bringing your desires into reality. Learn advanced manifestation techniques to create the life you truly desire.',
    'Sparkles',
    6,
    10,
    NOW()
  )
ON CONFLICT (name) DO UPDATE SET
  slug = EXCLUDED.slug,
  description = EXCLUDED.description,
  icon = EXCLUDED.icon,
  order_index = EXCLUDED.order_index,
  total_levels = EXCLUDED.total_levels;

-- Verify pillars
SELECT 'STEP 1 COMPLETE - Pillars:' as status, COUNT(*) as count FROM pillars;

-- ============================================================================
-- STEP 2: COURSES (One per pillar)
-- ============================================================================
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
VALUES
  (
    'c1111111-1111-1111-1111-111111111111',
    'b8a3c4d5-e6f7-8901-2345-67890abcdef0',
    'Master Your Mind Course',
    'Learn to control your thoughts and unlock your potential through proven mind mastery techniques.',
    '/1._Master_Your_Mind.webp',
    315,
    1,
    true,
    NOW(),
    NOW()
  ),
  (
    'c2222222-2222-2222-2222-222222222222',
    'b8a3c4d5-e6f7-8901-2345-67890abcdef1',
    'Energy Mastery Course',
    'Optimize your energy for peak performance with advanced energy management strategies.',
    '/2._Align_with_Opportunity.webp',
    315,
    2,
    true,
    NOW(),
    NOW()
  ),
  (
    'c3333333-3333-3333-3333-333333333333',
    'b8a3c4d5-e6f7-8901-2345-67890abcdef2',
    'Emotional Liberation Course',
    'Free yourself from limiting emotions and embrace your emotional power.',
    '/3._Emotional_Liberation.webp',
    315,
    3,
    true,
    NOW(),
    NOW()
  ),
  (
    'c4444444-4444-4444-4444-444444444444',
    'b8a3c4d5-e6f7-8901-2345-67890abcdef3',
    'Belief Transformation Course',
    'Reprogram your subconscious beliefs for lasting transformation and success.',
    '/4._Belief_System_Reprogramming.webp',
    315,
    4,
    true,
    NOW(),
    NOW()
  ),
  (
    'c5555555-5555-5555-5555-555555555555',
    'b8a3c4d5-e6f7-8901-2345-67890abcdef4',
    'Vibrational Alignment Course',
    'Align your frequency with your desires through vibrational mastery.',
    '/5._Vibrational_Alignment.webp',
    315,
    5,
    true,
    NOW(),
    NOW()
  ),
  (
    'c6666666-6666-6666-6666-666666666666',
    'b8a3c4d5-e6f7-8901-2345-67890abcdef5',
    'Manifestation Mastery Course',
    'Master the art of manifestation and create your desired reality.',
    '/6._Quantum_Manifestation.webp',
    315,
    6,
    true,
    NOW(),
    NOW()
  )
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  cover_image = EXCLUDED.cover_image,
  total_duration_minutes = EXCLUDED.total_duration_minutes,
  order_index = EXCLUDED.order_index,
  is_published = EXCLUDED.is_published,
  updated_at = NOW();

-- Verify courses
SELECT 'STEP 2 COMPLETE - Courses:' as status, COUNT(*) as count FROM courses;

-- ============================================================================
-- STEP 3: AFFIRMATIONS (Linked to pillars)
-- ============================================================================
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
VALUES
  (
    'a1111111-1111-1111-1111-111111111111',
    'Love & Self-Worth',
    'I am worthy of love and respect. I embrace my authentic self with compassion and grace. My heart is open to giving and receiving love freely.',
    'self-love',
    'b8a3c4d5-e6f7-8901-2345-67890abcdef2',
    true,
    1,
    NOW(),
    NOW()
  ),
  (
    'a2222222-2222-2222-2222-222222222222',
    'Success & Abundance',
    'I attract success and abundance effortlessly. Opportunities flow to me naturally. I am aligned with the frequency of prosperity and wealth.',
    'abundance',
    'b8a3c4d5-e6f7-8901-2345-67890abcdef4',
    true,
    2,
    NOW(),
    NOW()
  ),
  (
    'a3333333-3333-3333-3333-333333333333',
    'Health & Vitality',
    'My body is strong, healthy, and vibrant. I nurture my wellbeing with every choice. Vitality flows through every cell of my being.',
    'health',
    'b8a3c4d5-e6f7-8901-2345-67890abcdef1',
    true,
    3,
    NOW(),
    NOW()
  ),
  (
    'a4444444-4444-4444-4444-444444444444',
    'Confidence & Power',
    'I am confident and capable in all I do. I trust in my abilities and inner wisdom. My power comes from within and radiates outward.',
    'confidence',
    'b8a3c4d5-e6f7-8901-2345-67890abcdef0',
    true,
    4,
    NOW(),
    NOW()
  ),
  (
    'a5555555-5555-5555-5555-555555555555',
    'Peace & Calm',
    'I am at peace with myself and the world. Tranquility flows through me like a gentle stream. I choose calm in every moment.',
    'peace',
    'b8a3c4d5-e6f7-8901-2345-67890abcdef2',
    true,
    5,
    NOW(),
    NOW()
  ),
  (
    'a6666666-6666-6666-6666-666666666666',
    'Gratitude & Joy',
    'I am grateful for all the blessings in my life. Joy fills my heart each day. I celebrate the abundance that surrounds me.',
    'gratitude',
    'b8a3c4d5-e6f7-8901-2345-67890abcdef5',
    true,
    6,
    NOW(),
    NOW()
  )
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  content = EXCLUDED.content,
  category = EXCLUDED.category,
  pillar_id = EXCLUDED.pillar_id,
  is_active = EXCLUDED.is_active,
  display_order = EXCLUDED.display_order,
  updated_at = NOW();

-- Verify affirmations
SELECT 'STEP 3 COMPLETE - Affirmations:' as status, COUNT(*) as count FROM affirmation_library;

-- ============================================================================
-- STEP 4: GRATITUDE PROMPTS (Linked to pillars)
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
VALUES
  (
    'g1111111-1111-1111-1111-111111111111',
    'What made you smile today?',
    'daily',
    'b8a3c4d5-e6f7-8901-2345-67890abcdef2',
    true,
    1,
    NOW(),
    NOW()
  ),
  (
    'g2222222-2222-2222-2222-222222222222',
    'Who are you grateful for and why?',
    'relationships',
    'b8a3c4d5-e6f7-8901-2345-67890abcdef2',
    true,
    2,
    NOW(),
    NOW()
  ),
  (
    'g3333333-3333-3333-3333-333333333333',
    'What challenge taught you something valuable?',
    'growth',
    'b8a3c4d5-e6f7-8901-2345-67890abcdef3',
    true,
    3,
    NOW(),
    NOW()
  ),
  (
    'g4444444-4444-4444-4444-444444444444',
    'What abundance do you see in your life?',
    'abundance',
    'b8a3c4d5-e6f7-8901-2345-67890abcdef4',
    true,
    4,
    NOW(),
    NOW()
  )
ON CONFLICT (id) DO UPDATE SET
  prompt = EXCLUDED.prompt,
  category = EXCLUDED.category,
  pillar_id = EXCLUDED.pillar_id,
  is_active = EXCLUDED.is_active,
  display_order = EXCLUDED.display_order,
  updated_at = NOW();

-- Verify gratitude prompts
SELECT 'STEP 4 COMPLETE - Gratitude:' as status, COUNT(*) as count FROM gratitude_library;

-- ============================================================================
-- STEP 5: MEDITATIONS (Linked to pillars)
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
VALUES
  (
    'med11111-1111-1111-1111-111111111111',
    'Beginner Mindfulness',
    'A simple meditation to get started on your journey to inner peace and clarity.',
    '5 minutes',
    'beginner',
    'b8a3c4d5-e6f7-8901-2345-67890abcdef0',
    true,
    1,
    NOW(),
    NOW()
  ),
  (
    'med22222-2222-2222-2222-222222222222',
    'Stress Relief Meditation',
    'Release tension and find calm with this guided stress relief practice.',
    '10 minutes',
    'stress',
    'b8a3c4d5-e6f7-8901-2345-67890abcdef2',
    true,
    2,
    NOW(),
    NOW()
  ),
  (
    'med33333-3333-3333-3333-333333333333',
    'Deep Relaxation Journey',
    'Enter a state of profound peace and deep relaxation with this extended meditation.',
    '15 minutes',
    'relaxation',
    'b8a3c4d5-e6f7-8901-2345-67890abcdef4',
    true,
    3,
    NOW(),
    NOW()
  )
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  duration = EXCLUDED.duration,
  category = EXCLUDED.category,
  pillar_id = EXCLUDED.pillar_id,
  is_active = EXCLUDED.is_active,
  display_order = EXCLUDED.display_order,
  updated_at = NOW();

-- Verify meditations
SELECT 'STEP 5 COMPLETE - Meditations:' as status, COUNT(*) as count FROM meditation_library;

-- ============================================================================
-- STEP 6: LAUNCH COUPON (100% off for 30 days)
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
    'coup1111-1111-1111-1111-111111111111',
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
SELECT 'STEP 6 COMPLETE - Coupons:' as status, COUNT(*) as count FROM coupons WHERE is_active = true;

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

-- Show pillar details
SELECT 
  name as pillar_name,
  slug,
  icon,
  order_index
FROM pillars
ORDER BY order_index;

-- ============================================================================
-- EXPECTED RESULTS:
-- ============================================================================
-- ✅ Pillars: 6 records
-- ✅ Courses: 6 records (NEW - courses linked to pillars)
-- ✅ Affirmations: 6 records (NEW - affirmations with categories)
-- ✅ Gratitude: 4 records (NEW - gratitude prompts)
-- ✅ Meditations: 3 records (NEW - meditation library)
-- ✅ Coupons: 1 active (LAUNCH100 - 100% off for 30 days)
-- ============================================================================
