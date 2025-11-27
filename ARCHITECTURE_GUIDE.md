# Thrive Wealthy Life - Architecture & Best Practices Guide

## 🏗️ System Architecture Overview

### **Frontend Architecture**
```
Next.js 15.2 (Pages Router)
├── Pages (/src/pages)
│   ├── index.tsx (Dashboard/Homepage)
│   ├── ai-coach.tsx (AI Coaching Interface)
│   ├── settings.tsx (User Settings & Preferences)
│   ├── profile.tsx (User Profile & Stats)
│   └── [feature].tsx (Feature-specific pages)
├── Components (/src/components)
│   ├── ui/ (Shadcn/UI components)
│   ├── chat/ (AI Coach chat components)
│   ├── admin/ (Admin panel components)
│   └── [feature]/ (Feature-specific components)
├── Contexts (/src/contexts)
│   ├── AuthContext.tsx (Authentication state)
│   ├── ThemeProvider.tsx (Dark/Light mode)
│   ├── I18nContext.tsx (Internationalization)
│   └── CurrencyContext.tsx (Currency handling)
├── Services (/src/services)
│   ├── authService.ts (Auth operations)
│   ├── openAiService.ts (AI interactions)
│   ├── profileService.ts (User profile CRUD)
│   └── [feature]Service.ts (Feature-specific logic)
└── Integrations (/src/integrations)
    └── supabase/ (Supabase client & types)
```

### **Backend Architecture**
```
Supabase (PostgreSQL + Edge Functions)
├── Database (PostgreSQL)
│   ├── profiles (User profiles & settings)
│   ├── pricing_plans (Dynamic pricing config)
│   ├── content_library (Meditations, affirmations, etc.)
│   ├── user_goals (User objectives & progress)
│   ├── ai_coaching_history (Chat logs)
│   └── [feature]_tables (Feature-specific data)
├── Edge Functions (/supabase/functions)
│   ├── get-homepage-data (Dashboard data aggregation)
│   ├── handle-new-user (User onboarding automation)
│   ├── send-email (Email notifications)
│   └── sync-to-crm (CRM integration)
├── Storage (Supabase Storage)
│   ├── avatars/ (User profile photos)
│   ├── content/ (Media files)
│   └── documents/ (User uploads)
└── RLS Policies (Row-Level Security)
    └── User-scoped data access controls
```

---

## 🚀 Performance Optimization Strategy

### **1. Frontend Performance**

#### **Caching Strategy**
```typescript
// Implemented in /src/lib/cache.ts
const cache = {
  memory: new Map<string, CacheEntry>(),
  
  // Cache with TTL
  set(key: string, value: any, ttl: number = 5 * 60 * 1000) {
    this.memory.set(key, { value, expires: Date.now() + ttl });
  },
  
  // Get cached value if not expired
  get<T>(key: string): T | undefined {
    const entry = this.memory.get(key);
    if (!entry) return undefined;
    if (Date.now() > entry.expires) {
      this.memory.delete(key);
      return undefined;
    }
    return entry.value as T;
  }
};
```

**What to Cache:**
- ✅ User profile data (30s TTL)
- ✅ Dashboard content (5 min TTL)
- ✅ Pricing plans (15 min TTL)
- ✅ Static content (meditation library, etc.)

#### **Code Splitting**
```typescript
// Example: Lazy load heavy components
const ImmersiveMediaPlayer = dynamic(
  () => import("@/components/ImmersiveMediaPlayer").then(m => m.ImmersiveMediaPlayer),
  { ssr: false, loading: () => <Loader /> }
);
```

#### **Image Optimization**
```typescript
// Always use Next.js Image component
import Image from "next/image";

<Image
  src={meditation.image_url}
  alt={meditation.title}
  fill
  sizes="(max-width: 640px) 50vw, 25vw"
  className="object-cover"
  priority={false} // Only set true for above-the-fold images
/>
```

### **2. Backend Performance**

#### **Database Indexing**
```sql
-- Ensure indexes exist on frequently queried columns
CREATE INDEX IF NOT EXISTS idx_user_id ON profiles(id);
CREATE INDEX IF NOT EXISTS idx_plan ON profiles(plan);
CREATE INDEX IF NOT EXISTS idx_created_at ON ai_coaching_history(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_goals_user_id ON user_goals(user_id);
```

#### **Query Optimization**
```typescript
// ❌ BAD: N+1 query problem
const users = await supabase.from('profiles').select('*');
for (const user of users) {
  const goals = await supabase.from('user_goals')
    .select('*')
    .eq('user_id', user.id);
}

// ✅ GOOD: Join query
const { data } = await supabase
  .from('profiles')
  .select(`
    *,
    user_goals (*)
  `);
```

#### **Edge Function Optimization**
```typescript
// Use connection pooling
const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  {
    db: { schema: "public" },
    global: {
      headers: { "x-client-info": "edge-function" }
    }
  }
);
```

---

## 🔐 Security Best Practices

### **1. Authentication Security**

#### **Session Management**
```typescript
// Implement session caching with smart refresh
sessionCache: {
  data: null as Session | null,
  timestamp: 0,
  ttl: 30000, // 30 seconds
},

async getCurrentSession(): Promise<Session | null> {
  const now = Date.now();
  
  // Return cached session if valid
  if (this.sessionCache.data && now - this.sessionCache.timestamp < this.sessionCache.ttl) {
    return this.sessionCache.data;
  }
  
  // Fetch fresh session with timeout
  const sessionPromise = supabase.auth.getSession();
  const timeoutPromise = new Promise<{ data: { session: null } }>((resolve) =>
    setTimeout(() => resolve({ data: { session: null } }), 2000)
  );
  
  const { data } = await Promise.race([sessionPromise, timeoutPromise]);
  
  if (data.session) {
    this.sessionCache.data = data.session;
    this.sessionCache.timestamp = now;
  }
  
  return data.session;
}
```

#### **RLS Policy Template**
```sql
-- Enable RLS on all tables
ALTER TABLE your_table ENABLE ROW LEVEL SECURITY;

-- CRUD policies
CREATE POLICY "Users can view own records" ON your_table
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own records" ON your_table
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own records" ON your_table
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own records" ON your_table
  FOR DELETE USING (auth.uid() = user_id);
```

### **2. API Security**

#### **Rate Limiting**
```typescript
// Implement client-side rate limiting
const apiLimiter = new Map<string, number[]>();

function checkRateLimit(userId: string, limit: number = 10, window: number = 60000): boolean {
  const now = Date.now();
  const userRequests = apiLimiter.get(userId) || [];
  
  // Remove old requests outside window
  const recentRequests = userRequests.filter(time => now - time < window);
  
  if (recentRequests.length >= limit) {
    return false; // Rate limit exceeded
  }
  
  recentRequests.push(now);
  apiLimiter.set(userId, recentRequests);
  return true;
}
```

#### **Input Validation**
```typescript
// Use Zod for type-safe validation
import { z } from "zod";

const userProfileSchema = z.object({
  full_name: z.string().min(1).max(100),
  avatar_url: z.string().url().optional(),
  plan: z.enum(["free", "premium", "lifetime"])
});

// Validate before processing
const validatedData = userProfileSchema.parse(rawData);
```

---

## 🎨 UI/UX Best Practices

### **1. Responsive Design**

#### **Mobile-First Approach**
```typescript
// Always design for mobile first, then scale up
<div className="
  p-4 sm:p-6 md:p-8          // Responsive padding
  text-sm sm:text-base md:text-lg  // Responsive text
  grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4  // Responsive grid
">
  {/* Content */}
</div>
```

#### **Touch-Friendly Targets**
```typescript
// Minimum 44x44px touch targets
<Button 
  size="lg"  // Ensures proper size
  className="min-h-[44px] min-w-[44px]"
>
  Action
</Button>
```

### **2. Loading States**

#### **Skeleton Screens**
```typescript
// Show skeleton while loading
{isLoading ? (
  <Skeleton className="h-32 w-full rounded-lg" />
) : (
  <Card>{/* Actual content */}</Card>
)}
```

#### **Progressive Loading**
```typescript
// Load critical content first
useEffect(() => {
  const loadData = async () => {
    // 1. Show cached data immediately
    const cached = getCachedData();
    if (cached) setData(cached);
    
    // 2. Load fresh data in background
    const fresh = await fetchFreshData();
    setData(fresh);
    cacheData(fresh);
  };
  
  loadData();
}, []);
```

### **3. Error Handling**

#### **User-Friendly Error Messages**
```typescript
try {
  await riskyOperation();
} catch (error) {
  // ❌ BAD: Technical error
  toast({ title: "Error", description: error.message });
  
  // ✅ GOOD: User-friendly message
  toast({
    title: "Something went wrong",
    description: "We couldn't save your changes. Please try again.",
    variant: "destructive"
  });
}
```

---

## 📊 Monitoring & Analytics

### **1. Performance Monitoring**

#### **Core Web Vitals**
```typescript
// Already integrated via Vercel Speed Insights
import { SpeedInsights } from "@vercel/speed-insights/next";

export default function MyApp({ Component, pageProps }: AppProps) {
  return (
    <>
      <Component {...pageProps} />
      <SpeedInsights />
    </>
  );
}
```

#### **Error Tracking**
```typescript
// Implement error boundary
<ErrorBoundary
  fallback={(error, reset) => <ErrorFallback error={error} onReset={reset} />}
  resetKeys={[router.asPath]}
>
  <Component />
</ErrorBoundary>
```

### **2. User Analytics**

#### **Track Key Events**
```typescript
// Track important user actions
const trackEvent = (eventName: string, properties?: Record<string, any>) => {
  // Send to analytics service
  console.log('[Analytics]', eventName, properties);
};

// Usage
trackEvent('meditation_completed', { 
  duration: '10min', 
  pillar: 'Master Your Mind' 
});
```

---

## 🔄 State Management

### **1. Context Usage**

#### **Auth Context Pattern**
```typescript
// Centralized auth state
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  // Load and cache profile
  const loadProfile = async (userId: string) => {
    const cached = getCachedProfile(userId);
    if (cached) setProfile(cached);
    
    const fresh = await fetchProfile(userId);
    setProfile(fresh);
    cacheProfile(userId, fresh);
  };
  
  return (
    <AuthContext.Provider value={{ user, profile, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}
```

### **2. Local State Management**

#### **useState Best Practices**
```typescript
// ❌ BAD: Multiple related states
const [loading, setLoading] = useState(false);
const [error, setError] = useState(null);
const [data, setData] = useState(null);

// ✅ GOOD: Single combined state
const [state, setState] = useState({
  loading: false,
  error: null,
  data: null
});
```

---

## 🚢 Deployment Checklist

### **Pre-Launch Checklist**

- [ ] **Performance**
  - [ ] All images optimized
  - [ ] Code splitting implemented
  - [ ] Caching strategy in place
  - [ ] Database indexes created

- [ ] **Security**
  - [ ] All RLS policies enabled
  - [ ] API keys secured
  - [ ] Input validation implemented
  - [ ] Rate limiting configured

- [ ] **SEO**
  - [ ] Meta tags configured
  - [ ] Open Graph images set
  - [ ] Sitemap generated
  - [ ] robots.txt configured

- [ ] **Monitoring**
  - [ ] Error tracking enabled
  - [ ] Analytics integrated
  - [ ] Performance monitoring active
  - [ ] Uptime monitoring configured

- [ ] **Testing**
  - [ ] All features tested
  - [ ] Mobile responsiveness verified
  - [ ] Cross-browser compatibility checked
  - [ ] Load testing completed

---

## 📚 Additional Resources

### **Documentation**
- [Next.js Docs](https://nextjs.org/docs)
- [Supabase Docs](https://supabase.com/docs)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [Shadcn/UI](https://ui.shadcn.com)

### **Tools**
- [Lighthouse](https://developers.google.com/web/tools/lighthouse) - Performance auditing
- [React DevTools](https://react.dev/learn/react-developer-tools) - Debugging
- [Supabase Studio](https://supabase.com/dashboard) - Database management

---

**Last Updated:** 2025-11-27
**Version:** 1.0.0
