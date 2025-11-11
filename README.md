
# 🌟 Thrive Wealthy Life - Holistic Mindset Coaching Platform

A comprehensive digital sanctuary for personal growth, mindset mastery, and manifestation guidance. Built with Next.js, TypeScript, and modern web technologies.

## 🎯 Overview

**Thrive Wealthy Life** is a mobile and web application that integrates holistic self-development practices into a single, elegant platform. It helps users align their mind, energy, and wealth through proven mindset coaching techniques.

### Target Users
- Individuals seeking personal growth and transformation
- People interested in mindset mastery and manifestation
- Anyone looking to develop positive habits and mental training

## ✨ Core Features

### Free Content (Always Available After Registration)
1. **Daily Affirmations** - 500+ positive affirmations categorized by themes (Wealth, Health, Relationships, Purpose)
2. **Guided Meditations** - Customizable sessions (5, 10, 20 minutes) with progress tracking
3. **Gratitude Journaling** - Daily gratitude practice with AI prompts and beautiful gallery views

### Premium Content (Paid Subscription Required)
4. **Visualization Sessions** - Interactive visualization journeys with audio narration and slideshow mode
5. **Advanced Journaling** - Free-flow journaling with mood tracking and AI-powered reflection features
6. **Vision Board Creator** - Drag-and-drop digital vision boards with manifestation tools
7. **Habit Tracker** - Monitor daily habits with streak visualization and motivational rewards

## 🏗️ Technical Architecture

### Tech Stack
- **Framework**: Next.js 15.2 (Page Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS v3
- **UI Components**: Shadcn/UI
- **Icons**: Lucide React
- **Authentication**: LocalStorage-based (ready for backend integration)
- **State Management**: React Context API

### Project Structure
```
src/
├── components/
│   ├── ui/              # Shadcn/UI components
│   ├── Navigation.tsx   # Global navigation with auth state
│   ├── ProtectedRoute.tsx # Route protection wrapper
│   └── ThemeSwitch.tsx  # Dark/light mode toggle
├── contexts/
│   ├── AuthContext.tsx  # Authentication state management
│   └── ThemeProvider.tsx # Theme management
├── pages/
│   ├── index.tsx        # Homepage with pricing and features
│   ├── login.tsx        # User login
│   ├── register.tsx     # User registration
│   ├── affirmations.tsx # Daily affirmations (Free)
│   ├── meditation.tsx   # Guided meditations (Free)
│   ├── gratitude.tsx    # Gratitude journaling (Free)
│   ├── visualization.tsx # Visualization sessions (Premium)
│   ├── journaling.tsx   # Advanced journaling (Premium)
│   ├── vision-board.tsx # Vision board creator (Premium)
│   ├── habits.tsx       # Habit tracker (Premium)
│   ├── profile.tsx      # User dashboard
│   └── settings.tsx     # Account settings & subscription
└── styles/
    └── globals.css      # Global styles and theme variables
```

## 🎨 Design Philosophy

### Color Palette
- **Primary**: Warm orange/amber tones (#D97706, #F59E0B, #FBBF24)
- **Accent**: Complementary teal/cyan tones
- **Neutral**: Slate grays for backgrounds
- **Semantic**: Green for free content, brand colors for premium

### Design Principles
- Calm, elegant, and inspiring aesthetic
- Soft gradients (gold, white, deep blue)
- Smooth transitions and rounded cards
- Minimalistic icons and clean typography
- Mobile-first responsive design

## 🔐 Authentication System

### Current Implementation (LocalStorage-based Mock)
- User registration with email, password, and plan selection
- Login/logout functionality
- Protected routes for authenticated users
- Plan-based access control (Free, Premium, Lifetime)

### User Plans
1. **Free Plan** ($0/forever)
   - Daily Affirmations Library
   - Guided Meditations (5-20min)
   - Gratitude Journaling
   - Progress Tracking Dashboard
   - Community Support

2. **Premium Plan** ($9.99/month)
   - Everything in Free Plan
   - Advanced Visualization Sessions
   - AI Journaling Insights
   - Vision Board Creator
   - Habit Tracker with Streaks
   - Priority Support
   - Ad-Free Experience
   - Cloud Sync Across Devices

3. **Lifetime Plan** ($199 one-time)
   - Everything in Premium
   - Lifetime Access Forever
   - All Future Updates Included
   - Exclusive Content Library
   - Early Access to New Features
   - 1-on-1 Coaching Session
   - Unlimited Everything

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ 
- npm or yarn

### Installation
```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

### Environment Variables
Create a `.env.local` file in the root directory:
```env
# Future: Supabase Configuration (when connected)
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

# Future: OpenAI API (for AI features)
OPENAI_API_KEY=your_openai_api_key

# Future: Stripe (for payments)
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=your_stripe_key
STRIPE_SECRET_KEY=your_stripe_secret
```

## 🔄 Next Steps for Production

### 1. Backend Integration (Supabase Recommended)
- [ ] Connect Supabase project in Softgen interface
- [ ] Set up authentication tables and policies
- [ ] Create user profiles table with plan information
- [ ] Implement Row Level Security (RLS) policies
- [ ] Migrate localStorage auth to Supabase Auth

### 2. Database Schema
```sql
-- Users table (handled by Supabase Auth)
-- Additional user_profiles table
create table user_profiles (
  id uuid references auth.users primary key,
  name text,
  plan text default 'free',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Affirmations, meditations, gratitude, journaling, habits, vision boards tables
-- Each with user_id foreign key and appropriate fields
```

### 3. Payment Integration
- [ ] Set up Stripe account
- [ ] Implement Stripe Checkout for subscriptions
- [ ] Add webhook handlers for payment events
- [ ] Create customer portal for subscription management

### 4. AI Integration (OpenAI)
- [ ] Set up OpenAI API key
- [ ] Implement AI affirmation generation
- [ ] Add AI meditation script creation
- [ ] Create AI journaling insights feature
- [ ] Add personalized reflection prompts

### 5. Additional Features
- [ ] Push notifications for daily reminders
- [ ] Email notifications for milestones
- [ ] Progress analytics and insights
- [ ] Social sharing features
- [ ] Multi-language support (EN, FR, AR)
- [ ] Audio recording for personal affirmations
- [ ] Media upload for vision boards
- [ ] Export functionality (PDF, images)

## 📱 Features by Page

### Homepage (/)
- Hero section with compelling value proposition
- "Why Register?" section explaining benefits
- Feature showcase with free/premium indicators
- Pricing comparison table
- Testimonials section
- Call-to-action sections throughout

### Affirmations (/affirmations) - FREE
- Categorized affirmations (Wealth, Health, Relationships, Purpose)
- Search and filter functionality
- Favorite affirmations
- Daily affirmation suggestion
- Voice playback capability (future)

### Meditation (/meditation) - FREE
- Guided meditation sessions
- Duration selection (5, 10, 20 minutes)
- Progress tracking with streak counter
- Session history
- Meditation timer

### Gratitude (/gratitude) - FREE
- Daily gratitude journaling
- AI-powered prompts
- Gratitude gallery view
- Mood tracking
- Export weekly/monthly summaries

### Visualization (/visualization) - PREMIUM
- Interactive visualization sessions
- Audio narration
- Inspirational image slideshows
- Background music selection
- Save favorite journeys

### Journaling (/journaling) - PREMIUM
- Free-flow journaling with autosave
- Mood and focus area tags
- AI reflection and insights
- Keyword and emotion search
- Entry history

### Vision Board (/vision-board) - PREMIUM
- Digital vision board creator
- Drag-and-drop interface
- Image upload from device
- Add affirmations and quotes
- Manifestation mode animation

### Habits (/habits) - PREMIUM
- Add and track daily habits
- Streak visualization (calendar view)
- Progress rings and charts
- Link habits to goals
- Motivational rewards system

### Profile (/profile)
- User dashboard with statistics
- Activity overview
- Streak tracking
- Recent entries
- Achievement badges

### Settings (/settings)
- Account information
- Plan management and upgrade options
- Theme preferences (light/dark)
- Notification settings
- Language selection (future)

## 🎯 User Flow

### New User Journey
1. Visit homepage → See value proposition and free content
2. Click "Start Free Today" → Register with email/password
3. Select plan (Free, Premium, or Lifetime)
4. Access dashboard with unlocked features based on plan
5. Start using free tools (Affirmations, Meditation, Gratitude)
6. Upgrade to Premium when ready for advanced features

### Registered User Journey
1. Login with credentials
2. See personalized dashboard with progress
3. Access available features based on plan
4. Track progress and build streaks
5. Upgrade plan in Settings when desired

## 🔒 Security Considerations

### Current Implementation
- Client-side authentication (development only)
- LocalStorage for user data (not secure for production)
- No sensitive data storage

### Production Requirements
- Implement proper backend authentication (Supabase Auth)
- Use secure HTTP-only cookies for session management
- Implement CSRF protection
- Add rate limiting
- Enable HTTPS in production
- Implement Row Level Security in database
- Encrypt sensitive user data

## 🌐 Deployment

### Vercel (Recommended)
1. Push code to GitHub
2. Connect GitHub repo to Vercel
3. Configure environment variables
4. Deploy with one click

### Environment Configuration
- Add all required API keys in Vercel dashboard
- Set up Supabase connection
- Configure Stripe webhooks
- Enable OpenAI API access

## 📊 Analytics & Monitoring

### Recommended Tools
- **Analytics**: Vercel Analytics or Google Analytics
- **Error Tracking**: Sentry
- **User Behavior**: PostHog or Mixpanel
- **Performance**: Lighthouse CI

## 🤝 Contributing

This is a custom project built for mindset coaching and mental training. For feature requests or issues, please contact the development team.

## 📄 License

© 2025 Thrive Wealthy Life. All rights reserved.

## 🆘 Support

For technical support or questions about the platform:
- Contact Softgen Support for development issues
- Email support@thrivewealthylife.com for user assistance (when configured)

## 🎉 Acknowledgments

Built with:
- Next.js and React ecosystem
- Shadcn/UI component library
- Tailwind CSS
- Lucide Icons
- TypeScript

---

**Ready to Transform Your Mindset?** Start your journey with Thrive Wealthy Life today! 🌟

## 🤖 AI Integration

### Noem.AI REST API Integration

Thrive Wealthy Life integrates with Noem.AI's conversational AI platform, allowing the AI Coach to make REST API calls during conversations.

#### Features

- **Webhook Management**: Create and configure REST API endpoints through the admin dashboard
- **Dynamic Function Calling**: AI Coach can trigger external APIs based on conversation context
- **Execution Logging**: Track all webhook calls with detailed request/response logs
- **Flexible Configuration**: Support for POST, GET, PUT, DELETE methods with custom headers

#### Setup

1. **Configure Noem.AI Credentials**:
   ```env
   NEXT_PUBLIC_NOEM_AI_API_KEY=your_api_key
   NEXT_PUBLIC_NOEM_AI_AGENT_ID=your_agent_id
   NEXT_PUBLIC_NOEM_AI_BASE_URL=https://api.noem.ai/v1
   ```

2. **Access Webhook Management**:
   - Navigate to `/admin/webhooks`
   - Click "New Webhook" to create a REST API action
   - Configure endpoint, method, headers, and data properties

3. **Configure in Noem.AI Dashboard**:
   - Add the webhook as a REST API action in your Noem.AI bot
   - Use the webhook name as the function name
   - Define data properties that match your configuration

#### Webhook Configuration Example

```typescript
{
  name: "create_support_ticket",
  description: "Create a support ticket when user reports an issue",
  endpoint_url: "https://api.example.com/v1/tickets",
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "Authorization": "Bearer {{secrets.apiToken}}"
  },
  data_properties: [
    { name: "title", type: "String", description: "Issue title", required: true },
    { name: "description", type: "String", description: "Detailed description", required: true },
    { name: "priority", type: "String", description: "Priority level", required: false }
  ]
}
```

#### API Endpoints

- **Webhook Callback**: `POST /api/webhooks/noem-callback`
  - Receives function calls from Noem.AI
  - Processes webhook executions
  - Logs all interactions
