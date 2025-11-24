
# Tarvent Email Marketing Integration Guide

Complete guide for integrating Tarvent email marketing with Thrive Wealthy Life.

## Table of Contents
1. [Setup](#setup)
2. [Features](#features)
3. [API Endpoints](#api-endpoints)
4. [Webhooks](#webhooks)
5. [User Flows](#user-flows)
6. [Testing](#testing)

---

## Setup

### 1. Environment Variables

Add these to your `.env.local`:

```env
NEXT_PUBLIC_TARVENT_API_KEY=your_tarvent_api_key_here
NEXT_PUBLIC_TARVENT_API_URL=https://api.tarvent.com/v1
```

### 2. Webhook Configuration

Configure Tarvent to send webhooks to:
```
https://app.thrivewealthylife.com/api/webhooks/tarvent
```

**Events to subscribe to:**
- `email.opened` - Track email engagement
- `email.clicked` - Track link clicks
- `email.bounced` - Handle bounced emails
- `contact.unsubscribed` - Handle unsubscribes

### 3. Database Schema Updates

Add these columns to the `profiles` table:

```sql
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS last_email_engagement TIMESTAMP WITH TIME ZONE;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS email_bounced BOOLEAN DEFAULT FALSE;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS email_bounce_reason TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS email_unsubscribed BOOLEAN DEFAULT FALSE;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS email_unsubscribed_at TIMESTAMP WITH TIME ZONE;
```

---

## Features

### Automatic User Syncing

**On Registration:**
- New user is automatically added to Tarvent
- Tagged as `new_user` and `twl_member`
- Added to `main_list`
- Welcome email workflow triggered

**On Plan Upgrade:**
- User tagged with `premium_member` or `lifetime_member`
- Triggers upgrade-specific email sequences
- Updates custom fields with plan information

### Activity Tracking

The integration tracks:
- Pillar progress and completion
- Meditation sessions
- Gratitude entries
- Journaling activity
- Habit completions

This data powers:
- Behavioral segmentation
- Re-engagement campaigns
- Progress milestone emails

### Email Event Tracking

Monitors:
- Email opens (engagement tracking)
- Link clicks (interest tracking)
- Bounces (email validation)
- Unsubscribes (preference management)

---

## API Endpoints

### Webhook Handler

**POST** `/api/webhooks/tarvent`

Processes incoming Tarvent webhooks for email events.

**Request Body:**
```json
{
  "type": "email.opened",
  "data": {
    "email": "user@example.com",
    "campaign_id": "campaign_123",
    "opened_at": "2025-11-24T15:00:00Z"
  }
}
```

**Response:**
```json
{
  "received": true
}
```

---

## Webhooks

### Email Opened Event

Tracks when a user opens an email.

**Event Type:** `email.opened`

**Payload:**
```json
{
  "type": "email.opened",
  "data": {
    "email": "user@example.com",
    "campaign_id": "welcome_series_1",
    "opened_at": "2025-11-24T15:00:00Z"
  }
}
```

**Action:** Updates `last_email_engagement` timestamp in user profile.

### Email Clicked Event

Tracks when a user clicks a link in an email.

**Event Type:** `email.clicked`

**Payload:**
```json
{
  "type": "email.clicked",
  "data": {
    "email": "user@example.com",
    "campaign_id": "welcome_series_1",
    "link_url": "https://app.thrivewealthylife.com/today",
    "clicked_at": "2025-11-24T15:05:00Z"
  }
}
```

**Action:** Updates `last_email_engagement` timestamp.

### Email Bounced Event

Tracks bounced emails for deliverability management.

**Event Type:** `email.bounced`

**Payload:**
```json
{
  "type": "email.bounced",
  "data": {
    "email": "invalid@example.com",
    "bounce_type": "hard",
    "bounce_reason": "mailbox_not_found"
  }
}
```

**Action:** Marks email as bounced and stores reason.

### Contact Unsubscribed Event

Tracks when users unsubscribe from emails.

**Event Type:** `contact.unsubscribed`

**Payload:**
```json
{
  "type": "contact.unsubscribed",
  "data": {
    "email": "user@example.com",
    "unsubscribed_at": "2025-11-24T16:00:00Z"
  }
}
```

**Action:** Marks user as unsubscribed and stores timestamp.

---

## User Flows

### New User Registration

```mermaid
graph LR
A[User Signs Up] --> B[Create Account]
B --> C[Sync to Tarvent]
C --> D[Add to Main List]
D --> E[Tag as new_user]
E --> F[Trigger Welcome Email]
```

**Implementation:**
- Handled in `AuthContext.tsx` during registration
- Non-blocking - doesn't delay user experience
- Retries on failure

### Plan Upgrade

```mermaid
graph LR
A[User Upgrades] --> B[Stripe Payment]
B --> C[Webhook Received]
C --> D[Update Database]
D --> E[Tag in Tarvent]
E --> F[Trigger Upgrade Email]
```

**Implementation:**
- Handled in `/api/billing/webhook.ts`
- Tags user with plan-specific tags
- Triggers upgrade confirmation email

### Pillar Completion

```mermaid
graph LR
A[User Completes Activity] --> B[Update Progress]
B --> C[Track in Tarvent]
C --> D{100% Complete?}
D -->|Yes| E[Add Completion Tag]
D -->|No| F[Update Progress Data]
```

**Implementation:**
- Handled in `progressService.ts`
- Tracks completion percentage
- Adds milestone tags at 100%

---

## Testing

### Local Testing

1. **Set up ngrok tunnel:**
```bash
ngrok http 3000
```

2. **Update Tarvent webhook URL** with ngrok URL:
```
https://your-ngrok-url.ngrok.io/api/webhooks/tarvent
```

3. **Test webhook delivery** from Tarvent dashboard

### Test New User Registration

```typescript
// In your test file or browser console
await fetch('/api/auth/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'test@example.com',
    password: 'Test123!',
    fullName: 'Test User'
  })
});

// Check Tarvent dashboard for new contact
// Check for welcome email delivery
```

### Test Plan Upgrade

1. **Create test Stripe checkout:**
   - Use test card `4242 4242 4242 4242`
   - Complete payment flow
   
2. **Verify in Tarvent:**
   - Contact should have `premium_member` tag
   - Upgrade email should be sent

### Test Activity Tracking

```typescript
// Track a meditation completion
await progressService.trackActivityCompletion(
  userId,
  'Master Your Mind',
  'meditation'
);

// Check Tarvent for event tracking
// Verify custom fields updated
```

---

## Monitoring & Debugging

### View Tarvent Logs

Check `/api/webhooks/tarvent` logs:

```bash
# Vercel
vercel logs [deployment-url] --since=1h

# Local
# Check terminal where Next.js is running
```

### Common Issues

**❌ Webhook signature verification failed**
- **Cause:** Incorrect webhook secret
- **Fix:** Verify secret matches Tarvent dashboard

**❌ Contact not syncing**
- **Cause:** Invalid API key or malformed data
- **Fix:** Check API key in `.env.local` and payload format

**❌ Email not sending**
- **Cause:** Workflow not configured in Tarvent
- **Fix:** Set up workflows in Tarvent dashboard

### Debug Mode

Enable debug logging:

```typescript
// In tarventService.ts
const DEBUG = true;

if (DEBUG) {
  console.log('[Tarvent Debug]', endpoint, body);
}
```

---

## Best Practices

1. **Non-blocking operations:** All Tarvent calls use `void` promise pattern
2. **Error handling:** Failed syncs don't block user experience
3. **Data privacy:** Only essential data is synced
4. **Unsubscribe compliance:** Respect user preferences
5. **Rate limiting:** Batch operations when possible

---

## Support

**Tarvent Documentation:** https://docs.tarvent.com
**Tarvent API Reference:** https://docs.tarvent.com/api
**TWL Support:** contact@thrivewealthylife.com

