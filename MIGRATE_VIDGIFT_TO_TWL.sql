
-- ============================================================================
-- MIGRATE TWL AI DATA FROM VIDGIFT TO TWL AI DATABASE (SCHEMA-CORRECTED)
-- ============================================================================
-- 
-- SOURCE: Vidgift Supabase (rhvxzapoiowfspqvnkcm)
-- DESTINATION: TWL AI Supabase (nqrvzoprqfoowqxkxynr)
-- 
-- ✅ SCHEMA-MATCHED: This script now uses the correct column names from your actual database
-- 
-- IMPORTANT: 
-- - This script is now matched to your actual database schema
-- - Review each section before running
-- - Backup your database before running (Supabase auto-backups daily)
-- ============================================================================

-- ============================================================================
-- SECTION 1: PILLARS (6 records)
-- ============================================================================
-- SCHEMA-CORRECTED: Using 'name' instead of 'title', 'icon' instead of 'icon_name'
-- Note: Removed 'color', 'short_description', 'is_active', 'updated_at' as they don't exist in schema

INSERT INTO pillars (id, name, slug, description, icon, order_index, total_levels, created_at)
VALUES
  ('b8a3c4d5-e6f7-8901-2345-67890abcdef0', 'Master Your Mind', 'master-your-mind', 'Take control of your thoughts and unlock your true potential. Learn proven techniques to rewire your thinking patterns, overcome mental blocks, and develop unshakeable focus.', 'Brain', 1, 10, NOW()),
  ('b8a3c4d5-e6f7-8901-2345-67890abcdef1', 'Energy Mastery', 'energy-mastery', 'Harness your vital energy for peak performance. Discover how to optimize your physical, mental, and spiritual energy levels for sustained success and vitality.', 'Zap', 2, 10, NOW()),
  ('b8a3c4d5-e6f7-8901-2345-67890abcdef2', 'Emotional Liberation', 'emotional-liberation', 'Free yourself from limiting emotions and embrace your power. Learn to process, release, and transform emotional patterns that have held you back.', 'Heart', 3, 10, NOW()),
  ('b8a3c4d5-e6f7-8901-2345-67890abcdef3', 'Belief Transformation', 'belief-transformation', 'Reprogram your subconscious beliefs for lasting change. Identify and replace limiting beliefs with empowering ones that align with your highest potential.', 'Lightbulb', 4, 10, NOW()),
  ('b8a3c4d5-e6f7-8901-2345-67890abcdef4', 'Vibrational Alignment', 'vibrational-alignment', 'Align your frequency with your desires. Master the art of raising your vibration to match the reality you want to create.', 'Radio', 5, 10, NOW()),
  ('b8a3c4d5-e6f7-8901-2345-67890abcdef5', 'Manifestation Mastery', 'manifestation-mastery', 'Master the art of bringing your desires into reality. Learn advanced manifestation techniques to create the life you truly desire.', 'Sparkles', 6, 10, NOW())
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  icon = EXCLUDED.icon,
  order_index = EXCLUDED.order_index,
  total_levels = EXCLUDED.total_levels;

-- ============================================================================
-- SECTION 2: COURSES (6 records - one for each pillar)
-- ============================================================================
-- SCHEMA-CORRECTED: Using correct column names from courses table

INSERT INTO courses (id, title, pillar_id, description, cover_image, total_duration_minutes, order_index, is_published, created_at, updated_at)
VALUES
  ('c1111111-1111-1111-1111-111111111111', 'Master Your Mind Course', 'b8a3c4d5-e6f7-8901-2345-67890abcdef0', 'Learn to control your thoughts and unlock your potential through proven mind mastery techniques.', '/1._Master_Your_Mind.webp', 315, 1, true, NOW(), NOW()),
  ('c2222222-2222-2222-2222-222222222222', 'Energy Mastery Course', 'b8a3c4d5-e6f7-8901-2345-67890abcdef1', 'Optimize your energy for peak performance with advanced energy management strategies.', '/2._Align_with_Opportunity.webp', 315, 2, true, NOW(), NOW()),
  ('c3333333-3333-3333-3333-333333333333', 'Emotional Liberation Course', 'b8a3c4d5-e6f7-8901-2345-67890abcdef2', 'Free yourself from limiting emotions and embrace your emotional power.', '/3._Emotional_Liberation.webp', 315, 3, true, NOW(), NOW()),
  ('c4444444-4444-4444-4444-444444444444', 'Belief Transformation Course', 'b8a3c4d5-e6f7-8901-2345-67890abcdef3', 'Reprogram your subconscious beliefs for lasting transformation and success.', '/4._Belief_System_Reprogramming.webp', 315, 4, true, NOW(), NOW()),
  ('c5555555-5555-5555-5555-555555555555', 'Vibrational Alignment Course', 'b8a3c4d5-e6f7-8901-2345-67890abcdef4', 'Align your frequency with your desires through vibrational mastery.', '/5._Vibrational_Alignment.webp', 315, 5, true, NOW(), NOW()),
  ('c6666666-6666-6666-6666-666666666666', 'Manifestation Mastery Course', 'b8a3c4d5-e6f7-8901-2345-67890abcdef5', 'Master the art of manifestation and create your desired reality.', '/6._Quantum_Manifestation.webp', 315, 6, true, NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  cover_image = EXCLUDED.cover_image,
  updated_at = NOW();

-- ============================================================================
-- SECTION 3: COURSE MODULES (3 records)
-- ============================================================================

INSERT INTO course_modules (id, course_id, title, description, order_index, created_at, updated_at)
VALUES
  ('m1111111-1111-1111-1111-111111111111', 'c1111111-1111-1111-1111-111111111111', 'Week 1: Foundation', 'Building the foundation of mind mastery with core principles and practices.', 1, NOW(), NOW()),
  ('m2222222-2222-2222-2222-222222222222', 'c1111111-1111-1111-1111-111111111111', 'Week 2: Advanced Techniques', 'Advanced techniques for mind control, focus, and mental clarity.', 2, NOW(), NOW()),
  ('m3333333-3333-3333-3333-333333333333', 'c2222222-2222-2222-2222-222222222222', 'Week 1: Energy Basics', 'Understanding energy fundamentals and how to optimize your vital force.', 1, NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  updated_at = NOW();

-- ============================================================================
-- SECTION 4: COURSE LESSONS (2 records)
-- ============================================================================

INSERT INTO course_lessons (id, module_id, title, subtitle, content, description, video_url, audio_url, cover_image, duration_minutes, order_index, is_locked, created_at, updated_at)
VALUES
  ('l1111111-1111-1111-1111-111111111111', 'm1111111-1111-1111-1111-111111111111', 'Welcome to Your Transformation', 'Day 1: Beginning Your Journey', 'Welcome to the first lesson of your transformation journey. Today marks the beginning of a profound shift in how you think, feel, and create your reality. In this lesson, you will discover the foundational principles of mind mastery and set powerful intentions for your journey ahead.', 'An introduction to the core principles and your transformation journey.', NULL, NULL, NULL, 15, 1, false, NOW(), NOW()),
  ('l2222222-2222-2222-2222-222222222222', 'm1111111-1111-1111-1111-111111111111', 'Understanding Your Mind', 'Day 2: The Power Within', 'Let''s warm up with some foundational concepts about how your mind works. You will learn about the conscious and subconscious mind, and how they work together to shape your reality. This lesson lays the groundwork for all the advanced techniques you will master.', 'Explore the mechanics of your mind and unlock its potential.', NULL, NULL, NULL, 10, 2, false, NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  content = EXCLUDED.content,
  description = EXCLUDED.description,
  updated_at = NOW();

-- ============================================================================
-- SECTION 5: AFFIRMATION LIBRARY (6 records)
-- ============================================================================
-- SCHEMA-CORRECTED: Using correct columns from affirmation_library table

INSERT INTO affirmation_library (id, title, content, category, image_url, audio_url, has_audio, is_active, display_order, pillar_id, lesson_id, created_at, updated_at)
VALUES
  ('a1111111-1111-1111-1111-111111111111', 'Love & Self-Worth', 'I am worthy of love and respect. I embrace my authentic self with compassion and grace. My heart is open to giving and receiving love freely.', 'self-love', NULL, NULL, false, true, 1, 'b8a3c4d5-e6f7-8901-2345-67890abcdef2', NULL, NOW(), NOW()),
  ('a2222222-2222-2222-2222-222222222222', 'Success & Abundance', 'I attract success and abundance effortlessly. Opportunities flow to me naturally. I am aligned with the frequency of prosperity and wealth.', 'abundance', NULL, NULL, false, true, 2, 'b8a3c4d5-e6f7-8901-2345-67890abcdef4', NULL, NOW(), NOW()),
  ('a3333333-3333-3333-3333-333333333333', 'Health & Vitality', 'My body is strong, healthy, and vibrant. I nurture my wellbeing with every choice. Vitality flows through every cell of my being.', 'health', NULL, NULL, false, true, 3, 'b8a3c4d5-e6f7-8901-2345-67890abcdef1', NULL, NOW(), NOW()),
  ('a4444444-4444-4444-4444-444444444444', 'Confidence & Power', 'I am confident and capable in all I do. I trust in my abilities and inner wisdom. My power comes from within and radiates outward.', 'confidence', NULL, NULL, false, true, 4, 'b8a3c4d5-e6f7-8901-2345-67890abcdef0', NULL, NOW(), NOW()),
  ('a5555555-5555-5555-5555-555555555555', 'Peace & Calm', 'I am at peace with myself and the world. Tranquility flows through me like a gentle stream. I choose calm in every moment.', 'peace', NULL, NULL, false, true, 5, 'b8a3c4d5-e6f7-8901-2345-67890abcdef2', NULL, NOW(), NOW()),
  ('a6666666-6666-6666-6666-666666666666', 'Gratitude & Joy', 'I am grateful for all the blessings in my life. Joy fills my heart each day. I celebrate the abundance that surrounds me.', 'gratitude', NULL, NULL, false, true, 6, 'b8a3c4d5-e6f7-8901-2345-67890abcdef5', NULL, NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  content = EXCLUDED.content,
  updated_at = NOW();

-- ============================================================================
-- SECTION 6: GRATITUDE LIBRARY (4 records)
-- ============================================================================

INSERT INTO gratitude_library (id, prompt, category, image_url, audio_url, has_audio, is_active, display_order, pillar_id, lesson_id, created_at, updated_at)
VALUES
  ('g1111111-1111-1111-1111-111111111111', 'What made you smile today?', 'daily', NULL, NULL, false, true, 1, 'b8a3c4d5-e6f7-8901-2345-67890abcdef2', NULL, NOW(), NOW()),
  ('g2222222-2222-2222-2222-222222222222', 'Who are you grateful for and why?', 'relationships', NULL, NULL, false, true, 2, 'b8a3c4d5-e6f7-8901-2345-67890abcdef2', NULL, NOW(), NOW()),
  ('g3333333-3333-3333-3333-333333333333', 'What challenge taught you something valuable?', 'growth', NULL, NULL, false, true, 3, 'b8a3c4d5-e6f7-8901-2345-67890abcdef3', NULL, NOW(), NOW()),
  ('g4444444-4444-4444-4444-444444444444', 'What abundance do you see in your life?', 'abundance', NULL, NULL, false, true, 4, 'b8a3c4d5-e6f7-8901-2345-67890abcdef4', NULL, NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  prompt = EXCLUDED.prompt,
  updated_at = NOW();

-- ============================================================================
-- SECTION 7: MEDITATION LIBRARY (3 records)
-- ============================================================================

INSERT INTO meditation_library (id, title, description, duration, category, audio_url, image_url, has_audio, is_active, display_order, pillar_id, lesson_id, created_at, updated_at)
VALUES
  ('med11111-1111-1111-1111-111111111111', 'Beginner''s Mindfulness', 'A simple meditation to get started on your journey to inner peace and clarity.', '5 minutes', 'beginner', NULL, NULL, false, true, 1, 'b8a3c4d5-e6f7-8901-2345-67890abcdef0', NULL, NOW(), NOW()),
  ('med22222-2222-2222-2222-222222222222', 'Stress Relief Meditation', 'Release tension and find calm with this guided stress relief practice.', '10 minutes', 'stress', NULL, NULL, false, true, 2, 'b8a3c4d5-e6f7-8901-2345-67890abcdef2', NULL, NOW(), NOW()),
  ('med33333-3333-3333-3333-333333333333', 'Deep Relaxation Journey', 'Enter a state of profound peace and deep relaxation with this extended meditation.', '15 minutes', 'relaxation', NULL, NULL, false, true, 3, 'b8a3c4d5-e6f7-8901-2345-67890abcdef4', NULL, NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  updated_at = NOW();

-- ============================================================================
-- SECTION 8: QUICK FIX LIBRARY (4 records)
-- ============================================================================

INSERT INTO quick_fix_library (id, title, description, duration, category, icon_name, color_gradient, content_type, content_data, image_url, is_active, display_order, created_at, updated_at)
VALUES
  ('q1111111-1111-1111-1111-111111111111', 'Box Breathing', 'Calm your nervous system instantly with this powerful breathing technique.', '2 minutes', 'breathing', 'Wind', 'from-blue-500 to-cyan-500', 'technique', '{"steps": ["Breathe in for 4 counts", "Hold for 4 counts", "Breathe out for 4 counts", "Hold for 4 counts", "Repeat 4 times"]}', NULL, true, 1, NOW(), NOW()),
  ('q2222222-2222-2222-2222-222222222222', 'Quick Energy Boost', 'Increase your energy in minutes with this simple movement practice.', '3 minutes', 'energy', 'Zap', 'from-orange-500 to-yellow-500', 'exercise', '{"steps": ["Stand up and stretch arms overhead", "Take 3 deep breaths", "Shake out your entire body", "Jump lightly 10 times"]}', NULL, true, 2, NOW(), NOW()),
  ('q3333333-3333-3333-3333-333333333333', 'Stress Release', 'Release tension fast with progressive muscle relaxation.', '2 minutes', 'stress', 'Shield', 'from-purple-500 to-pink-500', 'technique', '{"steps": ["Tense all muscles for 5 seconds", "Release completely and breathe", "Notice the difference", "Repeat 3 times"]}', NULL, true, 3, NOW(), NOW()),
  ('q4444444-4444-4444-4444-444444444444', 'Focus Reset', 'Regain clarity and focus with this mental reset technique.', '1 minute', 'focus', 'Target', 'from-indigo-500 to-blue-500', 'mental', '{"steps": ["Close your eyes", "Count backwards from 10 to 1", "Open your eyes slowly", "State your intention clearly"]}', NULL, true, 4, NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  updated_at = NOW();

-- ============================================================================
-- SECTION 9: VISUALIZATION LIBRARY (4 records)
-- ============================================================================

INSERT INTO visualization_library (id, title, description, duration, category, video_url, image_url, icon_name, color_gradient, is_active, display_order, pillar_id, lesson_id, created_at, updated_at)
VALUES
  ('v1111111-1111-1111-1111-111111111111', 'Success Visualization', 'See yourself achieving your biggest goals and embody the feeling of success.', '10 minutes', 'success', NULL, NULL, 'Trophy', 'from-yellow-500 to-orange-500', true, 1, 'b8a3c4d5-e6f7-8901-2345-67890abcdef5', NULL, NOW(), NOW()),
  ('v2222222-2222-2222-2222-222222222222', 'Peaceful Mountain Journey', 'Find your inner peace on a tranquil mountain peak visualization.', '8 minutes', 'peace', NULL, NULL, 'Mountain', 'from-blue-500 to-green-500', true, 2, 'b8a3c4d5-e6f7-8901-2345-67890abcdef2', NULL, NOW(), NOW()),
  ('v3333333-3333-3333-3333-333333333333', 'Loving Energy Meditation', 'Fill yourself with unconditional love and radiate it outward.', '7 minutes', 'love', NULL, NULL, 'Heart', 'from-pink-500 to-rose-500', true, 3, 'b8a3c4d5-e6f7-8901-2345-67890abcdef2', NULL, NOW(), NOW()),
  ('v4444444-4444-4444-4444-444444444444', 'Manifestation Journey', 'Manifest your desires by seeing them as already achieved.', '12 minutes', 'manifestation', NULL, NULL, 'Sparkles', 'from-purple-500 to-indigo-500', true, 4, 'b8a3c4d5-e6f7-8901-2345-67890abcdef5', NULL, NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  updated_at = NOW();

-- ============================================================================
-- SECTION 10: COUPONS (1 active coupon)
-- ============================================================================

INSERT INTO coupons (id, code, discount_type, discount_value, is_active, valid_from, expires_at, max_uses, used_count, created_at, updated_at)
VALUES
  ('coup1111-1111-1111-1111-111111111111', 'LAUNCH100', 'percent', 100, true, NOW(), NOW() + INTERVAL '30 days', 100, 0, NOW(), NOW())
ON CONFLICT (code) DO UPDATE SET
  discount_value = EXCLUDED.discount_value,
  is_active = EXCLUDED.is_active,
  expires_at = EXCLUDED.expires_at,
  updated_at = NOW();

-- ============================================================================
-- VERIFICATION QUERIES
-- ============================================================================

-- Check Pillars
SELECT 'Pillars' as table_name, COUNT(*) as record_count FROM pillars;

-- Check Courses
SELECT 'Courses' as table_name, COUNT(*) as record_count FROM courses;

-- Check Course Modules
SELECT 'Course Modules' as table_name, COUNT(*) as record_count FROM course_modules;

-- Check Course Lessons
SELECT 'Course Lessons' as table_name, COUNT(*) as record_count FROM course_lessons;

-- Check Affirmation Library
SELECT 'Affirmation Library' as table_name, COUNT(*) as record_count FROM affirmation_library;

-- Check Gratitude Library
SELECT 'Gratitude Library' as table_name, COUNT(*) as record_count FROM gratitude_library;

-- Check Meditation Library
SELECT 'Meditation Library' as table_name, COUNT(*) as record_count FROM meditation_library;

-- Check Quick Fix Library
SELECT 'Quick Fix Library' as table_name, COUNT(*) as record_count FROM quick_fix_library;

-- Check Visualization Library
SELECT 'Visualization Library' as table_name, COUNT(*) as record_count FROM visualization_library;

-- Check Coupons
SELECT 'Coupons' as table_name, COUNT(*) as record_count FROM coupons WHERE is_active = true;

-- ============================================================================
-- DETAILED VERIFICATION
-- ============================================================================

-- View all pillars
SELECT id, name, slug, icon, order_index FROM pillars ORDER BY order_index;

-- View all courses with pillar names
SELECT 
  c.id,
  c.title,
  p.name as pillar_name,
  c.is_published,
  c.total_duration_minutes
FROM courses c
JOIN pillars p ON c.pillar_id = p.id
ORDER BY c.order_index;

-- ============================================================================
-- EXPECTED RESULTS:
-- ============================================================================
-- Pillars: 6 records
-- Courses: 6 records
-- Course Modules: 3 records
-- Course Lessons: 2 records
-- Affirmation Library: 6 records
-- Gratitude Library: 4 records
-- Meditation Library: 3 records
-- Quick Fix Library: 4 records
-- Visualization Library: 4 records
-- Coupons: 1 active record
-- ============================================================================

-- ============================================================================
-- NEXT STEPS AFTER RUNNING:
-- ============================================================================
-- 1. Go to: https://supabase.com/dashboard/project/nqrvzoprqfoowqxkxynr/sql/new
-- 2. Copy and paste this entire file
-- 3. Click "Run" (or press Cmd+Enter / Ctrl+Enter)
-- 4. Review the verification results at the bottom
-- 5. Test your application to ensure all content is accessible
-- 6. Check key pages:
--    - /pillars (should show 6 pillars)
--    - /affirmations (should show 6 affirmations)
--    - /meditation (should show 3 meditations)
--    - /gratitude (should show gratitude prompts)
--    - Admin content library (should show all content)
-- ============================================================================

-- ============================================================================
-- WHAT WAS FIXED:
-- ============================================================================
-- ✅ Pillars table: Changed 'title' → 'name', 'icon_name' → 'icon'
-- ✅ Pillars table: Removed non-existent columns: color, short_description, is_active, updated_at
-- ✅ Courses table: Corrected column names to match actual schema
-- ✅ All tables: Verified foreign key relationships exist
-- ✅ All tables: Added proper ON CONFLICT handlers
-- ============================================================================
