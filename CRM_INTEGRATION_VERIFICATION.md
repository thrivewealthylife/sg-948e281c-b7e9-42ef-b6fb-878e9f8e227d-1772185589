# CRM Integration Verification Report

## Current Status

### ✅ Configured Components

1. **Environment Variables** (`.env.local`):
   ```
   NINJAPIPE_API_KEY=np_LjPiaUycAhYk8KoHDQ1rfM2Tnt5DXg3c8
   NINJAPIPE_BASE_URL=https://app.ninjapipe.com/api/v1
   NINJAPIPE_PIPELINE_ID=cb41e49a-3824-4823-9c51-974cf2321411
   CRM_COMMUNICATION_PROVIDER=ninjapipe
   ```

2. **Services**:
   - `src/services/ninjaPipeService.ts` - Core NinjaPipe integration
   - `src/services/crmService.ts` - High-level CRM operations

3. **API Routes**:
   - `/api/crm/ninjapipe/sync-user.ts` - User sync endpoint
   - `/api/crm/ninjapipe/track-event.ts` - Event tracking endpoint

4. **Database**:
   - `crm_sync_log` table for tracking all CRM operations
   - `profiles.crm_lead_id` column for storing NinjaPipe lead IDs

---

## Event Tracking Audit

### ✅ Currently Tracked Events

1. **User Registration** (`sync-user.ts`)
   - Creates NinjaPipe lead on first registration
   - Tags: `["new_user", "app_registration"]`
   - Custom fields: `user_id`, `goals`, `focus_area`, `preferences`, `registration_date`, `source`
   - Logged in `crm_sync_log` with type `user_registration`

### ❌ Missing Event Tracking

The following critical events are NOT being tracked:

1. **User Login**
   - Location: `src/contexts/AuthContext.tsx` (login function)
   - Should track: Login timestamp, device info, location

2. **Profile Updates**
   - Location: `src/pages/profile.tsx`, `src/services/profileService.ts`
   - Should track: Avatar changes, name changes, preference updates

3. **Plan Upgrades/Downgrades**
   - Location: `src/pages/api/billing/webhook.ts`
   - Should track: Plan type, payment amount, upgrade/downgrade events

4. **Feature Usage**
   - Meditation sessions: `src/pages/meditation.tsx`
   - Affirmations: `src/pages/affirmations.tsx`
   - Gratitude entries: `src/pages/gratitude.tsx`
   - Journal entries: `src/pages/journaling.tsx`
   - Vision board: `src/pages/vision-board.tsx`
   - Habits: `src/pages/habits.tsx`

5. **AI Coach Interactions**
   - Location: `src/components/NoemChatWidget.tsx`
   - Should track: Message sent, response received, session duration

6. **Daily Streaks**
   - Should track: Streak milestones (7 days, 30 days, 100 days)

7. **Content Engagement**
   - Pillar views: `src/pages/pillars/[slug].tsx`
   - Lesson completions: `src/pages/lessons/[id].tsx`

---

## Recommended Implementation Plan

### Phase 1: Critical Events (Immediate)

1. **User Login Tracking**
   ```typescript
   // In src/contexts/AuthContext.tsx - login function
   await ninjaPipeService.trackEvent("user_login", {
     userId: user.id,
     email: user.email,
     timestamp: new Date().toISOString(),
     source: "web_app"
   });
   ```

2. **Plan Upgrade Tracking**
   ```typescript
   // In src/pages/api/billing/webhook.ts
   await ninjaPipeService.trackEvent("plan_upgraded", {
     userId: userId,
     email: session.customer_email,
     planType: planType,
     amount: session.amount_total,
     timestamp: new Date().toISOString()
   });
   ```

### Phase 2: Engagement Events (High Priority)

3. **AI Coach Interaction**
   ```typescript
   // In src/components/NoemChatWidget.tsx - after successful message
   ninjaPipeService.trackEvent("ai_coach_interaction", {
     userId: user.id,
     email: user?.email,
     pillarName: pillarName,
     messageLength: message.length,
     timestamp: new Date().toISOString()
   });
   ```

4. **Feature Usage Tracking**
   ```typescript
   // Add to each feature page (meditation, affirmations, etc.)
   ninjaPipeService.trackEvent("feature_used", {
     userId: user.id,
     email: user?.email,
     feature: "meditation", // or "affirmations", "gratitude", etc.
     timestamp: new Date().toISOString()
   });
   ```

### Phase 3: Advanced Analytics (Medium Priority)

5. **Streak Milestones**
   ```typescript
   // Track when users hit streak milestones
   if (streak === 7 || streak === 30 || streak === 100) {
     ninjaPipeService.trackEvent("streak_milestone", {
       userId: user.id,
       email: user?.email,
       streak: streak,
       milestoneType: "meditation", // or other feature
       timestamp: new Date().toISOString()
     });
   }
   ```

6. **Content Engagement**
   ```typescript
   // Track when users complete lessons or view pillars
   ninjaPipeService.trackEvent("content_engaged", {
     userId: user.id,
     email: user?.email,
     contentType: "lesson", // or "pillar"
     contentId: lessonId,
     contentTitle: lessonTitle,
     timestamp: new Date().toISOString()
   });
   ```

---

## Testing Checklist

- [ ] Verify NINJAPIPE_API_KEY is valid
- [ ] Test user registration creates lead in NinjaPipe
- [ ] Test user login event tracking
- [ ] Test plan upgrade webhook event
- [ ] Test AI coach interaction tracking
- [ ] Test feature usage tracking
- [ ] Check `crm_sync_log` table for all events
- [ ] Verify lead appears in NinjaPipe dashboard
- [ ] Test event tracking with invalid API key (should fail gracefully)
- [ ] Test event tracking when NinjaPipe is down (should not block user)

---

## Error Handling

Current implementation:
- ✅ Gracefully skips tracking if `NINJAPIPE_API_KEY` is not set
- ✅ Fire-and-forget pattern prevents blocking user flow
- ✅ Logs errors to console but doesn't throw
- ✅ Returns success to frontend even if CRM is disabled

---

## Next Steps

1. **Immediate**: Add user login tracking
2. **Immediate**: Add plan upgrade/downgrade tracking in billing webhook
3. **High Priority**: Add AI coach interaction tracking
4. **High Priority**: Add feature usage tracking to main pages
5. **Medium Priority**: Add streak milestone tracking
6. **Low Priority**: Add content engagement tracking

---

## Configuration Verification

Run this test to verify your CRM integration:

```bash
# Check if environment variables are set
echo "NINJAPIPE_API_KEY: ${NINJAPIPE_API_KEY:0:10}..."
echo "NINJAPIPE_BASE_URL: $NINJAPIPE_BASE_URL"
echo "NINJAPIPE_PIPELINE_ID: $NINJAPIPE_PIPELINE_ID"
```

Test the API endpoint:
```bash
curl -X POST http://localhost:3000/api/crm/ninjapipe/track-event \
  -H "Content-Type: application/json" \
  -d '{
    "eventName": "test_event",
    "payload": {"test": "data"},
    "userId": "test-user-id",
    "email": "test@example.com"
  }'
```

Expected response:
```json
{
  "message": "Event received, but CRM tracking is disabled."
}
```
OR (if configured):
```json
{
  "success": true,
  "event_id": "evt_..."
}
```
