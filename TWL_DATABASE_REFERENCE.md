
# TWL (Thrive Wealthy Life) Database Reference

**Project:** Thrive Wealthy Life  
**Supabase Project ID:** `nqrvzoprqfoowqxkxynr`  
**Supabase URL:** `https://nqrvzoprqfoowqxkxynr.supabase.co`  
**Database:** PostgreSQL (via Supabase)  
**Schema:** `public`

## Database Verification

✅ **Connection Status:** ACTIVE  
✅ **Total Tables:** 101 base tables  
✅ **Total Views:** 1 view (content_library)  
✅ **Last Verified:** 2025-12-03

## Core TWL Database Structure

### User & Authentication
- `profiles` - User profile information
- `admins` - Admin user management
- `admin_invitations` - Admin invitation system
- `role_change_audit` - Role modification tracking
- `oauth_clients` - OAuth client management
- `oauth_access_tokens` - OAuth tokens
- `oauth_authorization_codes` - OAuth codes
- `oauth_refresh_tokens` - OAuth refresh tokens

### Six Pillars System (TWL-Specific)
- `pillars` - The 6 core pillars of TWL
- `pillar_agents` - AI agents for each pillar
- `pillar_agent_sections` - Content sections for pillar agents
- `pillar_progress` - User progress through pillars

### Programs & Courses
- `programs` - TWL transformation programs
- `program_enrollments` - User program enrollment
- `courses` - Educational courses
- `course_modules` - Course module structure
- `course_lessons` - Individual lessons
- `lesson_practice_content` - Practice exercises for lessons
- `lesson_quizzes` - Quiz content
- `lesson_tasks` - Task assignments
- `lesson_schedules` - Lesson scheduling
- `user_course_enrollments` - Course enrollment tracking
- `user_lesson_progress` - Lesson completion tracking
- `module_completions` - Module completion tracking
- `course_certificates` - Certificate generation

### Pipeline System (TWL-Specific)
- `pipelines` - Daily exercise pipelines
- `pipeline_sessions` - User pipeline session data
- `user_journey_sessions` - User transformation journey tracking

### Content Libraries
- `affirmation_library` - Affirmation content
- `gratitude_library` - Gratitude prompts
- `meditation_library` - Meditation content
- `visualization_library` - Visualization exercises
- `quick_fix_library` - Quick reset content
- `shorts_library` - Short-form content
- `content_categories` - Content categorization
- `content_library` (VIEW) - Unified content view

### User Engagement
- `affirmation_favorites` - User favorites
- `affirmation_reviews` - User reviews
- `gratitude_favorites` - Gratitude favorites
- `meditation_favorites` - Meditation favorites
- `user_content_interactions` - Content interaction tracking
- `user_practice_history` - Practice session history

### Personal Development Tools
- `gratitude_entries` - User gratitude journal
- `journal_entries` - Personal journaling
- `habits` - Habit tracking setup
- `habit_completions` - Habit completion log
- `user_goals` - User goal setting
- `user_mood_logs` - Mood tracking
- `user_reminders` - User reminder system
- `vision_boards` - Vision board creation
- `vision_board_sections` - Vision board sections
- `vision_board_items` - Individual vision board items
- `vision_board_images` - Vision board image storage

### AI Coaching System
- `ai_coaching_sessions` - AI coaching session tracking
- `ai_coaching_history` - Historical coaching data
- `master_agent_sections` - Master AI agent content
- `noem_agents` - NOEM AI agent integration
- `noem_chat_sessions` - NOEM chat sessions
- `noem_instructions_log` - AI instruction logging

### E-commerce & Billing
- `products` - Product catalog
- `product_variations` - Product variants
- `pricing_plans` - Subscription plans
- `pricing_config` - Pricing configuration
- `global_stripe_config` - Stripe settings
- `stripe_config` - Additional Stripe config
- `coupons` - Discount coupons
- `coupon_redemptions` - Coupon usage tracking
- `orders` - Order management
- `order_items` - Order line items
- `cart_items` - Shopping cart
- `digital_deliveries` - Digital product delivery
- `upsell_products` - Upsell product configuration

### System & Infrastructure
- `webhooks` - Webhook management
- `noem_ai_webhooks` - NOEM AI webhooks
- `noem_ai_webhook_logs` - Webhook logging
- `email_queue` - Email sending queue
- `background_jobs` - Background job processing
- `activity_logs` - System activity logging
- `site_settings` - Global site configuration
- `site_customization` - UI customization
- `integrations` - Third-party integrations
- `user_backups` - User data backup
- `user_preferences` - User preferences
- `user_token_usage` - API token usage tracking

### CRM Integration
- `crm_events` - CRM event tracking
- `crm_sync_log` - CRM synchronization logs

### Events & Calendar
- `events` - Event management
- `family_events` - Family event tracking
- `event_customizations` - Event customization
- `event_reminders` - Event reminder system
- `invitees` - Event invitation management

### Quiz & Assessment
- `quiz_questions` - Quiz questions
- `quiz_answers` - Quiz answer options
- `quiz_attempts` - Quiz attempt tracking
- `user_quiz_attempts` - User quiz history

### Media & Documents
- `media_items` - Media file management
- `document_references` - Document reference system

### Support & Communication
- `support_tickets` - Support ticket system
- `data_deletion_requests` - GDPR data deletion
- `collaborators` - Collaboration management
- `daily_sessions` - Daily session tracking
- `user_progress` - Overall user progress

## Important Notes for Future Development

1. **Always use TWL-specific table names** - Do not reference VidGift table structures
2. **Schema is `public`** - All tables are in the public schema
3. **Use TWL-specific naming conventions:**
   - `user_` prefix for user-related tables
   - `pillar_` prefix for pillar-related tables
   - `pipeline_` prefix for pipeline system
   - `lesson_` prefix for lesson-related content

4. **Database Connection:**
   - Always use the Supabase client from `src/integrations/supabase/client.ts`
   - Connection string uses `nqrvzoprqfoowqxkxynr` project reference
   - Auth storage key: `twl-auth`

5. **RLS Policies:**
   - All new tables MUST have Row Level Security enabled
   - Follow TWL pattern: `auth.uid() = user_id` for user-scoped data
   - Public read policies for content libraries

## Migration Status

✅ All data has been migrated from VidGift to TWL  
✅ Database structure is complete and operational  
✅ No further VidGift references should be made

---

**Last Updated:** 2025-12-03  
**Verified By:** Softgen AI Assistant  
**Status:** Production Ready
