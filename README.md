# Thrive Wealthy Life (TWL) - AI-Powered Wellness Platform

A comprehensive personal development and wellness platform built with Next.js, TypeScript, and Supabase. Features AI coaching, habit tracking, meditation, gratitude journaling, and more.

## 🚀 Tech Stack

- **Framework**: Next.js 15.2 (Pages Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS v3
- **UI Components**: Shadcn/UI
- **Icons**: Lucide React
- **Backend**: Supabase (PostgreSQL, Auth, Storage)
- **AI Integration**: Noem.AI for conversational AI coaching
- **Payment**: Stripe
- **CRM**: NinjaPipe integration

## 📋 Features

### Core Features
- 🧘 Meditation Library with guided sessions
- 📝 Gratitude Journaling
- 🎯 Goal Setting & Progress Tracking
- 🔄 Habit Tracking with streaks
- 🎨 Vision Board creation
- 📊 Personal Development Pillars
- 🤖 AI Coach powered by Noem.AI
- 📱 Responsive design for all devices

### Admin Features
- Content Library Management
- Course Builder for structured programs
- Webhook Configuration
- User Management
- Health Monitoring

## 🔧 Environment Setup

Create a `.env.local` file with the following variables:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# Noem AI
NOEM_API_KEY=your_noem_api_key

# TWL API Security
TWL_API_TOKEN=your_secure_random_token

# Stripe (optional)
STRIPE_SECRET_KEY=your_stripe_secret_key
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=your_stripe_publishable_key
STRIPE_WEBHOOK_SECRET=your_stripe_webhook_secret

# Admin Access
MASTER_ADMIN_EMAIL=admin@thrivewealthylife.com
MASTER_ADMIN_PASSWORD=your_secure_password
NEXT_PUBLIC_MASTER_ADMIN_EMAIL=admin@thrivewealthylife.com

# CRM Integration (optional)
NINJAPIPE_API_KEY=your_ninjapipe_key
```

## 🤖 Noem.AI Integration

### Native Widget Integration

The platform includes a native Noem.AI chatbot widget that can be embedded on any page:

```tsx
import { NoemNativeWidget } from "@/components/NoemNativeWidget";

// In your component
<NoemNativeWidget
  botId="your_bot_id"
  options={{
    inputMessagePlaceHolderText: "Type your message here...",
    disableCSS: false,
    disableFabButton: false
  }}
  onEventTriggered={(event, data) => {
    console.log("Bot event:", event, data);
  }}
/>
```

### REST API Actions for Noem

Configure these actions in your Noem dashboard (Actions → Add → REST API):

#### 1. Post Instruction API

**Name**: `twl_post_instruction_api`

**Description**: 
```
Call when the assistant wants TWL to perform an action (suggest_meditation, suggest_affirmation, suggest_practice, update_preference, celebrate_milestone, encourage_user). Collect instruction_type, user_id (use {{user.id}} if available), payload (object), optional reason/metadata. Confirm before sending.
```

**Endpoint**:
- Method: POST
- URL: `https://your-domain.com/api/noem/post-instruction`

**Headers**:
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer {{secrets.twlApiToken}}"
}
```

**Data Properties**:
- `instruction_type` (String, Required): One of suggest_meditation, suggest_affirmation, suggest_practice, update_preference, celebrate_milestone, encourage_user
- `user_id` (String, Required): User's UUID
- `payload` (Object, Required): Instruction-specific data
- `reason` (String, Optional): Explanation for the instruction
- `metadata` (Object, Optional): Additional context

**Sample Request Body**:
```json
{
  "instruction_type": "{{instruction_type}}",
  "user_id": "{{user_id}}",
  "payload": {{payload}},
  "reason": "{{reason}}",
  "metadata": {{metadata}}
}
```

#### 2. Send Event API

**Name**: `twl_send_event_api`

**Description**:
```
Log important user events (meditation_completed, session_started, goal_achieved, streak_milestone, pillar_progress). Collect event_type, user_id, data (object), optional metadata. Confirm before sending.
```

**Endpoint**:
- Method: POST
- URL: `https://your-domain.com/api/noem/send-event`

**Headers**:
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer {{secrets.twlApiToken}}"
}
```

**Data Properties**:
- `event_type` (String, Required): Type of event
- `user_id` (String, Required): User's UUID
- `data` (Object, Required): Event-specific data
- `metadata` (Object, Optional): Additional context

**Sample Request Body**:
```json
{
  "event_type": "{{event_type}}",
  "user_id": "{{user_id}}",
  "data": {{data}},
  "metadata": {{metadata}}
}
```

#### 3. Get User Context API

**Name**: `twl_get_user_context_api`

**Description**:
```
Fetch comprehensive user context including profile, goals, habits, recent progress, and gratitude entries. Use this to personalize coaching responses.
```

**Endpoint**:
- Method: GET or POST
- URL: `https://your-domain.com/api/noem/user-context`

**Headers**:
```json
{
  "Content-Type": "application/json"
}
```

**Query/Body Parameters**:
- `user_id` (String, Required): User's UUID

### Bot Decision Rules

Add these to your Noem bot's Instructions:

```
- When the user asks the app to perform an internal action, collect fields and call twl_post_instruction_api; confirm with the user first.
- When the user completes/reports an app event, collect fields and call twl_send_event_api; confirm first.
- To get user context for personalization, call twl_get_user_context_api with the user_id.
- If a required field is still missing after one follow-up, proceed with "TBD" so the flow isn't blocked.
- After API calls, read the JSON response and summarize (e.g., accepted/result, webhooks_notified).
```

## 🚀 Getting Started

1. **Clone the repository**
```bash
git clone <repository-url>
cd thrive-wealthy-life
```

2. **Install dependencies**
```bash
npm install
```

3. **Set up environment variables**
- Copy `.env.example` to `.env.local`
- Fill in all required values

4. **Run the development server**
```bash
npm run dev
```

5. **Build for production**
```bash
npm run build
npm start
```

## 📦 Project Structure

```
src/
├── components/        # React components
│   ├── ui/           # Shadcn UI components
│   ├── admin/        # Admin-specific components
│   └── ...
├── pages/            # Next.js pages
│   ├── api/         # API routes
│   ├── admin/       # Admin pages
│   └── ...
├── services/        # API service layers
├── contexts/        # React contexts
├── hooks/           # Custom React hooks
├── lib/            # Utility functions
├── styles/         # Global styles
└── integrations/   # Third-party integrations
    └── supabase/
```

## 🔒 Security

- All API endpoints require authentication
- Row Level Security (RLS) enabled on all Supabase tables
- CSRF protection on sensitive endpoints
- Bearer token authentication for Noem API endpoints
- Environment variables for sensitive data

## 📝 API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `GET /api/auth/callback` - OAuth callback

### Noem AI
- `POST /api/noem/chat` - Send message to AI agent
- `POST /api/noem/post-instruction` - Receive instructions from AI
- `POST /api/noem/send-event` - Send events to AI
- `GET /api/noem/user-context` - Get user context for AI
- `GET /api/noem/get-agent` - Get agent configuration

### Admin
- `POST /api/admin/delete-user` - Delete user account
- `POST /api/admin/update-role` - Update user role
- `GET /api/admin/health` - System health check

### Billing
- `POST /api/billing/create-checkout-session` - Create Stripe session
- `POST /api/billing/create-portal-session` - Customer portal
- `POST /api/billing/webhook` - Stripe webhooks

## 🧪 Testing

```bash
# Run linting
npm run lint

# Type check
npx tsc --noEmit

# Build check
npm run build
```

## 📄 License

Proprietary - All Rights Reserved

## 👥 Support

For support, email support@thrivewealthylife.com or visit our help center.

---

**Built with ❤️ by the Thrive Wealthy Life team**
