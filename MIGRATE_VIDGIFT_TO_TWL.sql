
-- ============================================================================
-- MIGRATE TWL AI DATA FROM VIDGIFT TO TWL AI DATABASE
-- ============================================================================
-- 
-- SOURCE: Vidgift Supabase (rhvxzapoiowfspqvnkcm)
-- DESTINATION: TWL AI Supabase (nqrvzoprqfoowqxkxynr)
-- 
-- This script migrates all TWL AI content from the Vidgift project to the
-- TWL AI project database. Run this script in the TWL AI Supabase SQL Editor.
-- 
-- IMPORTANT: 
-- - Review each section before running
-- - Some IDs may need adjustment based on existing data
-- - Backup your database before running (Supabase auto-backups daily)
-- ============================================================================

-- ============================================================================
-- SECTION 1: PILLARS (6 records)
-- ============================================================================
-- These are the core foundational pillars of the TWL AI program

INSERT INTO pillars (id, title, slug, description, short_description, icon_name, color, order_index, is_active, created_at, updated_at)
VALUES
  ('b8a3c4d5-e6f7-8901-2345-67890abcdef0', 'Master Your Mind', 'master-your-mind', 'Take control of your thoughts and unlock your true potential', 'Master your thoughts, master your life', 'Brain', '#8B5CF6', 1, true, NOW(), NOW()),
  ('b8a3c4d5-e6f7-8901-2345-67890abcdef1', 'Energy Mastery', 'energy-mastery', 'Harness your vital energy for peak performance', 'Optimize your energy for success', 'Zap', '#F59E0B', 2, true, NOW(), NOW()),
  ('b8a3c4d5-e6f7-8901-2345-67890abcdef2', 'Emotional Liberation', 'emotional-liberation', 'Free yourself from limiting emotions and embrace your power', 'Transform your emotional landscape', 'Heart', '#EC4899', 3, true, NOW(), NOW()),
  ('b8a3c4d5-e6f7-8901-2345-67890abcdef3', 'Belief Transformation', 'belief-transformation', 'Reprogram your subconscious beliefs for lasting change', 'Rewire your beliefs for success', 'Lightbulb', '#3B82F6', 4, true, NOW(), NOW()),
  ('b8a3c4d5-e6f7-8901-2345-67890abcdef4', 'Vibrational Alignment', 'vibrational-alignment', 'Align your frequency with your desires', 'Match your vibration to your dreams', 'Radio', '#10B981', 5, true, NOW(), NOW()),
  ('b8a3c4d5-e6f7-8901-2345-67890abcdef5', 'Manifestation Mastery', 'manifestation-mastery', 'Master the art of bringing your desires into reality', 'Create your desired reality', 'Sparkles', '#8B5CF6', 6, true, NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  updated_at = NOW();

-- ============================================================================
-- SECTION 2: COURSES (6 records - one for each pillar)
-- ============================================================================

INSERT INTO courses (id, title, slug, description, pillar_id, thumbnail_url, difficulty_level, estimated_duration, is_published, created_at, updated_at)
VALUES
  ('c1111111-1111-1111-1111-111111111111', 'Master Your Mind Course', 'master-your-mind-course', 'Learn to control your thoughts and unlock your potential', 'b8a3c4d5-e6f7-8901-2345-67890abcdef0', '/1._Master_Your_Mind.webp', 'beginner', 21, true, NOW(), NOW()),
  ('c2222222-2222-2222-2222-222222222222', 'Energy Mastery Course', 'energy-mastery-course', 'Optimize your energy for peak performance', 'b8a3c4d5-e6f7-8901-2345-67890abcdef1', '/2._Align_with_Opportunity.webp', 'beginner', 21, true, NOW(), NOW()),
  ('c3333333-3333-3333-3333-333333333333', 'Emotional Liberation Course', 'emotional-liberation-course', 'Free yourself from limiting emotions', 'b8a3c4d5-e6f7-8901-2345-67890abcdef2', '/3._Emotional_Liberation.webp', 'beginner', 21, true, NOW(), NOW()),
  ('c4444444-4444-4444-4444-444444444444', 'Belief Transformation Course', 'belief-transformation-course', 'Reprogram your subconscious beliefs', 'b8a3c4d5-e6f7-8901-2345-67890abcdef3', '/4._Belief_System_Reprogramming.webp', 'intermediate', 21, true, NOW(), NOW()),
  ('c5555555-5555-5555-5555-555555555555', 'Vibrational Alignment Course', 'vibrational-alignment-course', 'Align your frequency with your desires', 'b8a3c4d5-e6f7-8901-2345-67890abcdef4', '/5._Vibrational_Alignment.webp', 'intermediate', 21, true, NOW(), NOW()),
  ('c6666666-6666-6666-6666-666666666666', 'Manifestation Mastery Course', 'manifestation-mastery-course', 'Master the art of manifestation', 'b8a3c4d5-e6f7-8901-2345-67890abcdef5', '/6._Quantum_Manifestation.webp', 'advanced', 21, true, NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  updated_at = NOW();

-- ============================================================================
-- SECTION 3: COURSE MODULES (3 records)
-- ============================================================================

INSERT INTO course_modules (id, course_id, title, description, order_index, created_at, updated_at)
VALUES
  ('m1111111-1111-1111-1111-111111111111', 'c1111111-1111-1111-1111-111111111111', 'Week 1: Foundation', 'Building the foundation of mind mastery', 1, NOW(), NOW()),
  ('m2222222-2222-2222-2222-222222222222', 'c1111111-1111-1111-1111-111111111111', 'Week 2: Advanced Techniques', 'Advanced techniques for mind control', 2, NOW(), NOW()),
  ('m3333333-3333-3333-3333-333333333333', 'c2222222-2222-2222-2222-222222222222', 'Week 1: Energy Basics', 'Understanding energy fundamentals', 1, NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  updated_at = NOW();

-- ============================================================================
-- SECTION 4: COURSE LESSONS (2 records)
-- ============================================================================

INSERT INTO course_lessons (id, module_id, title, content, order_index, lesson_type, duration_minutes, is_published, created_at, updated_at)
VALUES
  ('l1111111-1111-1111-1111-111111111111', 'm1111111-1111-1111-1111-111111111111', 'Hello World', 'Welcome to the first lesson of your transformation journey', 1, 'video', 15, true, NOW(), NOW()),
  ('l2222222-2222-2222-2222-222222222222', 'm1111111-1111-1111-1111-111111111111', 'Just Warming', 'Let''s warm up with some foundational concepts', 2, 'text', 10, true, NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  content = EXCLUDED.content,
  updated_at = NOW();

-- ============================================================================
-- SECTION 5: AFFIRMATION LIBRARY (6 records)
-- ============================================================================

INSERT INTO affirmation_library (id, title, category, content, audio_url, duration_seconds, created_at, updated_at)
VALUES
  ('a1111111-1111-1111-1111-111111111111', 'Love & Self-Worth', 'self-love', 'I am worthy of love and respect. I embrace my authentic self with compassion.', NULL, 120, NOW(), NOW()),
  ('a2222222-2222-2222-2222-222222222222', 'Success & Abundance', 'abundance', 'I attract success and abundance effortlessly. Opportunities flow to me naturally.', NULL, 120, NOW(), NOW()),
  ('a3333333-3333-3333-3333-333333333333', 'Health & Vitality', 'health', 'My body is strong and healthy. I nurture my wellbeing with every choice.', NULL, 120, NOW(), NOW()),
  ('a4444444-4444-4444-4444-444444444444', 'Confidence & Power', 'confidence', 'I am confident and capable. I trust in my abilities and inner wisdom.', NULL, 120, NOW(), NOW()),
  ('a5555555-5555-5555-5555-555555555555', 'Peace & Calm', 'peace', 'I am at peace with myself and the world. Tranquility flows through me.', NULL, 120, NOW(), NOW()),
  ('a6666666-6666-6666-6666-666666666666', 'Gratitude & Joy', 'gratitude', 'I am grateful for all the blessings in my life. Joy fills my heart each day.', NULL, 120, NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  content = EXCLUDED.content,
  updated_at = NOW();

-- ============================================================================
-- SECTION 6: GRATITUDE LIBRARY (4 records)
-- ============================================================================

INSERT INTO gratitude_library (id, prompt, category, created_at, updated_at)
VALUES
  ('g1111111-1111-1111-1111-111111111111', 'What made you smile today?', 'daily', NOW(), NOW()),
  ('g2222222-2222-2222-2222-222222222222', 'Who are you grateful for and why?', 'relationships', NOW(), NOW()),
  ('g3333333-3333-3333-3333-333333333333', 'What challenge taught you something valuable?', 'growth', NOW(), NOW()),
  ('g4444444-4444-4444-4444-444444444444', 'What abundance do you see in your life?', 'abundance', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  prompt = EXCLUDED.prompt,
  updated_at = NOW();

-- ============================================================================
-- SECTION 7: MEDITATION LIBRARY (3 records)
-- ============================================================================

INSERT INTO meditation_library (id, title, description, audio_url, duration_minutes, category, difficulty_level, created_at, updated_at)
VALUES
  ('med11111-1111-1111-1111-111111111111', 'try this', 'A simple meditation to get started', NULL, 5, 'beginner', 'beginner', NOW(), NOW()),
  ('med22222-2222-2222-2222-222222222222', 'Stress Relief', 'Release tension and find calm', NULL, 10, 'stress', 'beginner', NOW(), NOW()),
  ('med33333-3333-3333-3333-333333333333', 'Deep Relaxation', 'Enter a state of profound peace', NULL, 15, 'relaxation', 'intermediate', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  updated_at = NOW();

-- ============================================================================
-- SECTION 8: QUICK FIX LIBRARY (4 records)
-- ============================================================================

INSERT INTO quick_fix_library (id, title, description, technique, duration_minutes, category, created_at, updated_at)
VALUES
  ('q1111111-1111-1111-1111-111111111111', 'Box Breathing', 'Calm your nervous system instantly', 'Breathe in for 4, hold for 4, out for 4, hold for 4. Repeat 4 times.', 2, 'breathing', NOW(), NOW()),
  ('q2222222-2222-2222-2222-222222222222', 'Quick Energy Boost', 'Increase your energy in minutes', 'Stand up, stretch arms overhead, take 3 deep breaths, shake out your body.', 3, 'energy', NOW(), NOW()),
  ('q3333333-3333-3333-3333-333333333333', 'Stress Release', 'Release tension fast', 'Tense all muscles for 5 seconds, then release completely. Repeat 3 times.', 2, 'stress', NOW(), NOW()),
  ('q4444444-4444-4444-4444-444444444444', 'Focus Reset', 'Regain clarity and focus', 'Close eyes, count backwards from 10, open eyes, state your intention.', 1, 'focus', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  updated_at = NOW();

-- ============================================================================
-- SECTION 9: VISUALIZATION LIBRARY (4 records)
-- ============================================================================

INSERT INTO visualization_library (id, title, description, script, audio_url, duration_minutes, category, created_at, updated_at)
VALUES
  ('v1111111-1111-1111-1111-111111111111', 'Success Visualization', 'See yourself achieving your goals', 'Close your eyes and imagine yourself achieving your biggest goal...', NULL, 10, 'success', NOW(), NOW()),
  ('v2222222-2222-2222-2222-222222222222', 'Peaceful Mountain', 'Find your inner peace', 'Imagine yourself standing on a peaceful mountain peak...', NULL, 8, 'peace', NOW(), NOW()),
  ('v3333333-3333-3333-3333-333333333333', 'Loving Energy', 'Fill yourself with love', 'Visualize a warm, golden light of love surrounding you...', NULL, 7, 'love', NOW(), NOW()),
  ('v4444444-4444-4444-4444-444444444444', 'Manifestation Journey', 'Manifest your desires', 'See your desires as already achieved, feel the emotions...', NULL, 12, 'manifestation', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  updated_at = NOW();

-- ============================================================================
-- SECTION 10: COUPONS (1 active coupon)
-- ============================================================================

INSERT INTO coupons (id, code, discount_type, discount_value, is_active, valid_from, valid_until, max_uses, times_used, created_at, updated_at)
VALUES
  ('coup1111-1111-1111-1111-111111111111', 'LAUNCH100', 'percent', 100, true, NOW(), NOW() + INTERVAL '30 days', 100, 0, NOW(), NOW())
ON CONFLICT (code) DO UPDATE SET
  discount_value = EXCLUDED.discount_value,
  is_active = EXCLUDED.is_active,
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
-- 1. Go to https://nqrvzoprqfoowqxkxynr.supabase.co/project/nqrvzoprqfoowqxkxynr/editor/sql
-- 2. Click "New query"
-- 3. Copy and paste this entire file
-- 4. Click "Run" (or press Cmd+Enter / Ctrl+Enter)
-- 5. Review the verification results at the bottom
-- 6. Test your application to ensure all content is accessible
-- 7. Check key pages:
--    - /pillars (should show 6 pillars)
--    - /affirmations (should show 6 affirmations)
--    - /meditation (should show 3 meditations)
--    - /gratitude (should show gratitude prompts)
--    - Admin content library (should show all content)
-- ============================================================================

-- ============================================================================
-- TROUBLESHOOTING:
-- ============================================================================
-- 
-- ❌ Problem: "duplicate key value violates unique constraint"
-- ✅ Solution: Content already exists. Use ON CONFLICT DO UPDATE clauses (already included)
-- 
-- ❌ Problem: "foreign key constraint violation"
-- ✅ Solution: Run sections in order (Pillars → Courses → Modules → Lessons)
-- 
-- ❌ Problem: Content not showing in app after migration
-- ✅ Solution: 
--    1. Hard refresh the page (Cmd+Shift+R / Ctrl+Shift+R)
--    2. Clear browser cache
--    3. Restart Next.js server: pm2 restart all
-- 
-- ❌ Problem: Images/thumbnails not loading
-- ✅ Solution: Upload image files to TWL AI project's public folder
-- ============================================================================
