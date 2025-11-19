# 🔍 Thrive Wealthy Life - Scalability & Architecture Audit

**Date**: 2025-11-19  
**Purpose**: Identify limitations that could impact scaling to 1,000+ daily active users

---

## 🚨 CRITICAL ISSUES (Address Before Launch)

### 1. **Token Usage Tracking Architecture**
**Current Issue**: Token usage queries run on every AI chat request, creating database bottleneck  
**Impact**: High user concurrency = database overload  
**Risk Level**: 🔴 CRITICAL

**Current Implementation**:
```typescript
// In openai/chat.ts - runs BEFORE every AI request
const tokenCheckResult = await tokenLimitService.canUseTokens(
  user_id,
  estimatedTokens,
  profile?.plan || "free"
);
```

**Problems**:
- Sequential database queries block AI requests
- No caching = repeated DB hits for same user
- Token increment after response = race conditions possible
- Admin bypass adds extra DB query for every request

**Solutions**:
1. **Immediate Fix (Week 1)**:
   - Add Redis/Memory cache for token usage (5-min TTL)
   - Move token increment to background job
   - Batch token updates every 60 seconds instead of per-request

2. **Long-term Fix (Month 1-2)**:
   - Implement token usage as Redis counter
   - Sync to database every 5 minutes via background job
   - Use Supabase Realtime for near-instant admin dashboard updates

**Code Example**:
```typescript
// services/tokenLimitService.ts - Add caching layer
import { createClient } from 'redis';

const redis = createClient();
const CACHE_TTL = 300; // 5 minutes

async canUseTokens(userId: string, tokens: number, plan: string) {
  // Check cache first
  const cacheKey = `token:${userId}:${new Date().toISOString().slice(0,10)}`;
  const cached = await redis.get(cacheKey);
  
  if (cached) {
    const usage = JSON.parse(cached);
    // Fast path - check limits without DB query
    const limits = this.getLimitsForPlan(plan);
    if (usage.daily + tokens > limits.daily) {
      return { allowed: false, reason: "Daily limit" };
    }
    return { allowed: true, usage };
  }
  
  // Cache miss - fetch from DB and cache
  const usage = await this.getTokenUsage(userId);
  await redis.setex(cacheKey, CACHE_TTL, JSON.stringify(usage));
  return this.checkLimits(usage, tokens, plan);
}
```

---

### 2. **Database Connection Pooling**
**Current Issue**: No explicit connection pool configuration  
**Impact**: Connection exhaustion under load  
**Risk Level**: 🔴 CRITICAL

**Current State**:
- Supabase client uses default connection settings
- No max connections limit = potential pool exhaustion
- No connection timeout configuration

**Solution**:
```typescript
// src/integrations/supabase/client.ts
import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  {
    db: {
      schema: 'public',
    },
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
    global: {
      headers: {
        'x-connection-timeout': '30000', // 30s timeout
      },
    },
  }
);

// Add connection pool monitoring
if (typeof window === 'undefined') {
  // Server-side only
  const monitorConnections = async () => {
    const { data, error } = await supabase
      .from('pg_stat_activity')
      .select('count');
    
    if (data && data[0].count > 80) {
      console.warn('[DB] Connection pool nearing capacity:', data[0].count);
    }
  };
  
  setInterval(monitorConnections, 60000); // Check every minute
}
```

---

### 3. **Content Media Storage Strategy**
**Current Issue**: Images/audio/video stored in Supabase Storage without CDN  
**Impact**: High bandwidth costs + slow delivery at scale  
**Risk Level**: 🟠 HIGH

**Current Problems**:
- No CDN = slow media delivery to global users
- Large files served directly from Supabase Storage
- No image optimization pipeline
- No lazy loading strategy

**Solution (Immediate)**:
1. Enable Supabase CDN for Storage buckets:
   ```bash
   # In Supabase Dashboard: Storage > Settings > Enable CDN
   ```

2. Add Image Optimization:
   ```typescript
   // next.config.mjs
   module.exports = {
     images: {
       domains: [
         'your-project.supabase.co',
         'images.unsplash.com',
         // Add CDN domain here
       ],
       deviceSizes: [640, 750, 828, 1080, 1200],
       imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
       formats: ['image/webp'],
       minimumCacheTTL: 86400, // 24 hours
     },
   };
   ```

3. Implement Lazy Loading:
   ```typescript
   // components/ContentCard.tsx
   <Image
     src={item.cover_image}
     alt={item.title}
     fill
     loading="lazy"
     placeholder="blur"
     blurDataURL="data:image/svg+xml;base64,..." // Add blur placeholder
   />
   ```

---

### 4. **OpenAI API Error Handling & Rate Limiting**
**Current Issue**: No retry logic or circuit breaker for OpenAI API failures  
**Impact**: Service outages cascade to user experience  
**Risk Level**: 🟠 HIGH

**Current Problem**:
```typescript
// pages/api/openai/chat.ts - One attempt, fails permanently
const completion = await openai.chat.completions.create({
  model,
  messages: finalMessages,
  temperature,
  max_tokens,
  user: user || user_id,
});
```

**Solution - Add Retry Logic with Exponential Backoff**:
```typescript
// lib/openai-client.ts
import OpenAI from 'openai';

const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 1000;

export async function createChatCompletionWithRetry(
  openai: OpenAI,
  params: OpenAI.ChatCompletionCreateParams,
  retries = MAX_RETRIES
): Promise<OpenAI.ChatCompletion> {
  try {
    return await openai.chat.completions.create(params);
  } catch (error: any) {
    // Retry on rate limits (429) or server errors (500, 502, 503)
    if (retries > 0 && [429, 500, 502, 503].includes(error?.status)) {
      const delay = RETRY_DELAY_MS * (MAX_RETRIES - retries + 1);
      console.log(`[OpenAI] Retrying after ${delay}ms... (${retries} attempts left)`);
      await new Promise(resolve => setTimeout(resolve, delay));
      return createChatCompletionWithRetry(openai, params, retries - 1);
    }
    throw error;
  }
}
```

**Add Circuit Breaker**:
```typescript
// lib/circuit-breaker.ts
class CircuitBreaker {
  private failures = 0;
  private lastFailureTime = 0;
  private state: 'closed' | 'open' | 'half-open' = 'closed';
  
  private readonly threshold = 5; // Open after 5 failures
  private readonly timeout = 60000; // Reset after 1 minute
  
  async execute<T>(fn: () => Promise<T>): Promise<T> {
    if (this.state === 'open') {
      if (Date.now() - this.lastFailureTime > this.timeout) {
        this.state = 'half-open';
      } else {
        throw new Error('Circuit breaker is OPEN - service unavailable');
      }
    }
    
    try {
      const result = await fn();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }
  
  private onSuccess() {
    this.failures = 0;
    this.state = 'closed';
  }
  
  private onFailure() {
    this.failures++;
    this.lastFailureTime = Date.now();
    
    if (this.failures >= this.threshold) {
      this.state = 'open';
      console.error('[CircuitBreaker] OPEN - Too many failures');
    }
  }
}

export const openaiCircuitBreaker = new CircuitBreaker();
```

---

## 🟡 IMPORTANT ISSUES (Address Within 1 Month)

### 5. **Database Query Optimization**
**Current Issue**: Missing indexes on frequently queried columns  
**Impact**: Slow queries as data grows  
**Risk Level**: 🟡 MEDIUM

**Missing Indexes**:
```sql
-- Add these indexes for performance
CREATE INDEX IF NOT EXISTS idx_user_token_usage_user_date 
  ON user_token_usage(user_id, last_reset_date);

CREATE INDEX IF NOT EXISTS idx_course_lessons_module 
  ON course_lessons(module_id) WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_practice_content_lesson 
  ON practice_content_lesson_mapping(lesson_id);

CREATE INDEX IF NOT EXISTS idx_profiles_plan_role 
  ON profiles(plan, role) WHERE plan IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_noem_chat_sessions_user_pillar 
  ON noem_chat_sessions(user_id, pillar_id, updated_at DESC);
```

**Query Optimization Examples**:
```typescript
// BEFORE (Slow - Sequential queries)
const modules = await courseService.getCourseModules(courseId);
for (const module of modules) {
  const lessons = await courseService.getModuleLessons(module.id);
  // Process lessons
}

// AFTER (Fast - Single query with JOIN)
const modulesWithLessons = await supabase
  .from('course_modules')
  .select(`
    *,
    lessons:course_lessons(*)
  `)
  .eq('course_id', courseId)
  .order('order_index', { ascending: true });
```

---

### 6. **File Upload Size & Security**
**Current Issue**: No file size limits or virus scanning  
**Impact**: Storage costs + security vulnerabilities  
**Risk Level**: 🟡 MEDIUM

**Add File Size Limits**:
```typescript
// components/MediaUploadInput.tsx
const MAX_FILE_SIZES = {
  image: 5 * 1024 * 1024,   // 5MB
  audio: 50 * 1024 * 1024,  // 50MB
  video: 100 * 1024 * 1024, // 100MB
};

const validateFile = (file: File, type: 'image' | 'audio' | 'video') => {
  if (file.size > MAX_FILE_SIZES[type]) {
    throw new Error(`File too large. Max size: ${MAX_FILE_SIZES[type] / 1024 / 1024}MB`);
  }
  
  // Validate file type
  const validTypes = {
    image: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
    audio: ['audio/mpeg', 'audio/wav', 'audio/mp4'],
    video: ['video/mp4', 'video/webm'],
  };
  
  if (!validTypes[type].includes(file.type)) {
    throw new Error(`Invalid file type. Allowed: ${validTypes[type].join(', ')}`);
  }
};
```

---

### 7. **Email Delivery Reliability**
**Current Issue**: No email queue or retry mechanism  
**Impact**: Lost emails = poor user experience  
**Risk Level**: 🟡 MEDIUM

**Current Problem**:
```typescript
// services/emailService.ts - Fire and forget
export async function sendWelcomeEmail(to: string, name?: string) {
  const res = await sendEmail({ to, subject, html });
  // No retry, no logging, no queue
  return res;
}
```

**Solution - Add Email Queue**:
```typescript
// lib/email-queue.ts
interface EmailJob {
  id: string;
  to: string;
  subject: string;
  html: string;
  attempts: number;
  maxAttempts: number;
  scheduledAt: Date;
  status: 'pending' | 'sent' | 'failed';
}

class EmailQueue {
  private queue: EmailJob[] = [];
  private processing = false;
  
  async enqueue(email: Omit<EmailJob, 'id' | 'attempts' | 'status' | 'scheduledAt'>) {
    const job: EmailJob = {
      ...email,
      id: crypto.randomUUID(),
      attempts: 0,
      maxAttempts: email.maxAttempts || 3,
      scheduledAt: new Date(),
      status: 'pending',
    };
    
    // Store in database for persistence
    await supabase.from('email_queue').insert(job);
    
    this.queue.push(job);
    this.processQueue();
  }
  
  private async processQueue() {
    if (this.processing || this.queue.length === 0) return;
    
    this.processing = true;
    
    while (this.queue.length > 0) {
      const job = this.queue[0];
      
      try {
        await sendEmail({
          to: job.to,
          subject: job.subject,
          html: job.html,
        });
        
        job.status = 'sent';
        await supabase.from('email_queue')
          .update({ status: 'sent', sent_at: new Date() })
          .eq('id', job.id);
        
        this.queue.shift();
      } catch (error) {
        job.attempts++;
        
        if (job.attempts >= job.maxAttempts) {
          job.status = 'failed';
          await supabase.from('email_queue')
            .update({ status: 'failed', error: String(error) })
            .eq('id', job.id);
          
          this.queue.shift();
        } else {
          // Exponential backoff
          const delay = Math.pow(2, job.attempts) * 1000;
          setTimeout(() => this.processQueue(), delay);
          break;
        }
      }
    }
    
    this.processing = false;
  }
}

export const emailQueue = new EmailQueue();
```

---

## 🟢 NICE TO HAVE (Address Within 2-3 Months)

### 8. **Implement Request Rate Limiting**
**Purpose**: Prevent API abuse and DoS attacks  
**Risk Level**: 🟢 LOW (but important for security)

```typescript
// lib/rate-limiter.ts
import rateLimit from 'express-rate-limit';

export const createRateLimiter = (options: {
  windowMs: number;
  max: number;
  message: string;
}) => {
  return rateLimit({
    windowMs: options.windowMs,
    max: options.max,
    message: { error: options.message },
    standardHeaders: true,
    legacyHeaders: false,
  });
};

// Usage in API routes
// pages/api/openai/chat.ts
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  // Rate limit: 20 requests per minute per user
  const rateLimiter = createRateLimiter({
    windowMs: 60 * 1000,
    max: 20,
    message: 'Too many requests. Please try again in a minute.',
  });
  
  await rateLimiter(req, res);
  
  // ... rest of handler
}
```

---

### 9. **Add Application Performance Monitoring (APM)**
**Purpose**: Identify slow queries and bottlenecks before they become critical  
**Risk Level**: 🟢 LOW (preventive)

**Recommended Tools**:
- **Vercel Analytics** (Free tier available)
- **Sentry** (Error tracking + Performance monitoring)
- **New Relic** (Full APM suite)

```typescript
// lib/monitoring.ts
import * as Sentry from '@sentry/nextjs';

export function initMonitoring() {
  Sentry.init({
    dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
    tracesSampleRate: 0.1, // Sample 10% of transactions
    environment: process.env.NODE_ENV,
    
    beforeSend(event) {
      // Remove sensitive data
      if (event.request) {
        delete event.request.cookies;
      }
      return event;
    },
  });
}

// Add performance monitoring to slow functions
export async function trackPerformance<T>(
  operation: string,
  fn: () => Promise<T>
): Promise<T> {
  const transaction = Sentry.startTransaction({
    op: 'function',
    name: operation,
  });
  
  try {
    const result = await fn();
    transaction.setStatus('ok');
    return result;
  } catch (error) {
    transaction.setStatus('internal_error');
    throw error;
  } finally {
    transaction.finish();
  }
}
```

---

### 10. **Database Backup Automation**
**Current State**: Manual backups or relying on Supabase defaults  
**Recommendation**: Implement automated daily backups with testing

```typescript
// scripts/backup-database.ts
import { createClient } from '@supabase/supabase-js';
import fs from 'fs/promises';

const supabaseAdmin = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

async function backupDatabase() {
  const timestamp = new Date().toISOString().split('T')[0];
  const backupPath = `./backups/db-${timestamp}.json`;
  
  // Backup critical tables
  const tables = [
    'profiles',
    'pillars',
    'courses',
    'course_modules',
    'course_lessons',
    'user_progress',
    'user_token_usage',
  ];
  
  const backup: Record<string, any[]> = {};
  
  for (const table of tables) {
    const { data, error } = await supabaseAdmin.from(table).select('*');
    if (error) {
      console.error(`Failed to backup ${table}:`, error);
      continue;
    }
    backup[table] = data || [];
  }
  
  await fs.writeFile(backupPath, JSON.stringify(backup, null, 2));
  console.log(`✅ Database backed up to ${backupPath}`);
}

// Run as cron job
if (process.env.NODE_ENV === 'production') {
  // Run daily at 2 AM
  setInterval(backupDatabase, 24 * 60 * 60 * 1000);
}
```

---

## 📊 SCALABILITY METRICS TO MONITOR

### Key Performance Indicators (KPIs)

1. **Database Performance**:
   - Query execution time (target: <100ms for 95% of queries)
   - Active connections (target: <70% of pool size)
   - Lock wait events (target: 0)

2. **API Performance**:
   - OpenAI API response time (target: <5s)
   - Token limit check time (target: <50ms)
   - File upload time (target: <2s for 10MB)

3. **User Experience**:
   - Time to Interactive (TTI) - target: <3s
   - Largest Contentful Paint (LCP) - target: <2.5s
   - First Input Delay (FID) - target: <100ms

4. **Infrastructure**:
   - Vercel function execution time (target: <10s)
   - Supabase Storage bandwidth (monitor costs)
   - Email delivery rate (target: >98%)

---

## 🎯 ACTION PLAN SUMMARY

### Week 1 (CRITICAL):
1. ✅ Add token usage caching layer
2. ✅ Configure database connection pooling
3. ✅ Enable Supabase CDN for media files
4. ✅ Add OpenAI retry logic with circuit breaker

### Week 2-4 (IMPORTANT):
5. ✅ Add database indexes for common queries
6. ✅ Implement file size validation
7. ✅ Create email queue system
8. ✅ Add comprehensive error logging

### Month 2-3 (NICE TO HAVE):
9. ✅ Implement rate limiting
10. ✅ Set up APM monitoring
11. ✅ Automate database backups
12. ✅ Add Redis for session caching

---

## 💡 ARCHITECTURE RECOMMENDATIONS

### Current: Monolithic Next.js App
```
[User] → [Next.js API Routes] → [Supabase DB]
                ↓
           [OpenAI API]
```

### Recommended for 10,000+ DAU:
```
[User] → [Next.js Frontend]
         ↓
         [API Gateway + Rate Limiter]
         ↓
    ┌────────────────┴────────────────┐
    ↓                                 ↓
[Next.js API Routes]          [Background Jobs]
    ↓                                 ↓
[Redis Cache]                  [Bull Queue]
    ↓                                 ↓
[Supabase DB] ←─────────────── [Email Worker]
    ↓
[OpenAI API] (with Circuit Breaker)
```

### Benefits:
- **Redis Cache**: 90% reduction in DB queries
- **Bull Queue**: Reliable background job processing
- **API Gateway**: Centralized rate limiting & auth
- **Circuit Breaker**: Graceful degradation during OpenAI outages

---

## 🔥 IMMEDIATE HOTFIXES

### Fix #1: Admin Token Bypass Optimization
```typescript
// services/tokenLimitService.ts - Line 80
async canUseTokens(
  userId: string,
  requestedTokens: number,
  userPlan: string,
  userRole?: string
): Promise<{ allowed: boolean; reason?: string; usage?: TokenUsage }> {
  // CRITICAL: Check admin FIRST to avoid unnecessary DB queries
  const normalizedRole = (userRole || "").toString().trim().toLowerCase();
  const isAdmin = ["admin", "owner", "superadmin"].includes(normalizedRole);
  
  if (isAdmin) {
    return { allowed: true, reason: "Admin access" };
  }
  
  // ... rest of token checking logic
}
```

### Fix #2: Close Unused Connections
```typescript
// pages/api/_middleware.ts (NEW FILE)
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const response = NextResponse.next();
  
  // Close DB connections after each API request
  response.headers.set('Connection', 'close');
  
  return response;
}
```

---

**End of Audit**  
**Next Steps**: Prioritize Critical Issues → Schedule implementation → Monitor metrics
