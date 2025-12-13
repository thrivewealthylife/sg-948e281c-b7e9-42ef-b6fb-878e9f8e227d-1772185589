import { supabase } from "@/integrations/supabase/client";
import { tokenCache } from "@/lib/token-cache";

export interface TokenUsage {
  user_id: string;
  tokens_used_today: number;
  tokens_used_month: number;
  last_reset_date: string;
  last_reset_month: string;
}

export interface TokenLimits {
  daily: number;
  monthly: number;
  plan: string;
}

// Token limits by user tier
const TIER_LIMITS: Record<string, TokenLimits> = {
  free: {
    daily: 10000,      // ~7-10 chat sessions per day
    monthly: 200000,   // ~140-200 chat sessions per month
    plan: "free"
  },
  premium: {
    daily: 50000,      // ~35-50 chat sessions per day
    monthly: 1000000,  // ~700-1000 chat sessions per month
    plan: "premium"
  },
  // All premium variants (monthly, yearly, lifetime) use same limits
  monthly: {
    daily: 50000,
    monthly: 1000000,
    plan: "monthly"
  },
  yearly: {
    daily: 50000,
    monthly: 1000000,
    plan: "yearly"
  },
  lifetime: {
    daily: 50000,
    monthly: 1000000,
    plan: "lifetime"
  }
};

/**
 * Approximate token count for text (rough estimation)
 * More accurate would use tiktoken library, but this is close enough
 * Average: ~1 token per 4 characters in English
 */
export function estimateTokenCount(text: string): number {
  // Remove extra whitespace
  const cleaned = text.trim().replace(/\s+/g, " ");
  
  // Rough estimation: 1 token ≈ 4 characters
  // Add 10% buffer for special characters and formatting
  const baseCount = Math.ceil(cleaned.length / 4);
  const withBuffer = Math.ceil(baseCount * 1.1);
  
  return withBuffer;
}

/**
 * Calculate total tokens from messages array
 */
export function calculateMessageTokens(messages: Array<{ role: string; content: string }>): number {
  let total = 0;
  
  for (const msg of messages) {
    // Count content tokens
    total += estimateTokenCount(msg.content);
    
    // Add overhead for message structure (~4 tokens per message)
    total += 4;
  }
  
  // Add system overhead (~3 tokens)
  total += 3;
  
  return total;
}

export const tokenLimitService = {
  /**
   * Get token limits for a user's plan
   * CRITICAL: Case-insensitive and handles all plan variations
   */
  getLimitsForPlan(plan: string): TokenLimits {
    const normalizedPlan = (plan || "free").toLowerCase().trim();
    
    // Map all plan variations to standard plans
    const planMap: Record<string, string> = {
      "free": "free",
      "premium": "premium",
      "monthly": "monthly",
      "yearly": "yearly",
      "lifetime": "lifetime",
      // Handle any variations
      "pro": "premium",
      "paid": "premium",
      "annual": "yearly",
      "year": "yearly"
    };
    
    const mappedPlan = planMap[normalizedPlan] || "free";
    console.log("[TokenLimit] Plan mapping:", { original: plan, normalized: normalizedPlan, mapped: mappedPlan });
    
    return TIER_LIMITS[mappedPlan] || TIER_LIMITS.free;
  },

  /**
   * Get user's current token usage with caching
   */
  async getTokenUsage(userId: string): Promise<TokenUsage | null> {
    try {
      console.log("[TokenLimit] Fetching token usage for user:", userId);
      
      // PERFORMANCE: Check cache first to avoid DB query
      const cached = tokenCache.get(userId);
      if (cached) {
        console.log("[TokenLimit] Cache hit - using cached token usage");
        return cached as TokenUsage;
      }
      
      console.log("[TokenLimit] Cache miss - fetching from database");
      
      const { data, error } = await supabase
        .from("user_token_usage")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle();

      if (error) {
        console.error("[TokenLimit] Database error fetching token usage:", {
          code: error.code,
          message: error.message,
          details: error.details
        });
        
        if (error.code === "PGRST301" || error.message.includes("JWT")) {
          console.warn("[TokenLimit] Auth/connection error - returning null for graceful fallback");
          return null;
        }
        
        try {
          return await this.initializeTokenUsage(userId);
        } catch (initError) {
          console.error("[TokenLimit] Failed to initialize token usage:", initError);
          return null;
        }
      }

      if (!data) {
        console.log("[TokenLimit] No token usage record found, initializing...");
        try {
          return await this.initializeTokenUsage(userId);
        } catch (initError) {
          console.error("[TokenLimit] Failed to initialize token usage:", initError);
          return null;
        }
      }

      // Check if monthly reset is needed (daily reset is now handled by a cron job)
      const currentMonth = new Date().toISOString().slice(0, 7);

      if (data.last_reset_month.slice(0, 7) !== currentMonth) {
        console.log("[TokenLimit] Monthly reset needed");
        try {
          const resetData = await this.resetMonthlyUsage(userId);
          tokenCache.set(userId, resetData);
          return resetData;
        } catch (resetError) {
          console.error("[TokenLimit] Failed to reset monthly usage:", resetError);
          return data as TokenUsage;
        }
      }

      console.log("[TokenLimit] Token usage fetched successfully:", {
        tokensToday: data.tokens_used_today,
        tokensMonth: data.tokens_used_month
      });
      
      // PERFORMANCE: Cache the result
      tokenCache.set(userId, data as TokenUsage);
      
      return data as TokenUsage;
    } catch (error) {
      console.error("[TokenLimit] Unexpected error in getTokenUsage:", error);
      return null;
    }
  },

  /**
   * Initialize token usage for new user (using UPSERT to prevent duplicates)
   */
  async initializeTokenUsage(userId: string): Promise<TokenUsage> {
    const today = new Date().toISOString().split("T")[0];
    const currentMonth = new Date().toISOString().slice(0, 7) + "-01";

    const { data, error } = await supabase
      .from("user_token_usage")
      .upsert({
        user_id: userId,
        tokens_used_today: 0,
        tokens_used_month: 0,
        last_reset_date: today,
        last_reset_month: currentMonth
      }, {
        onConflict: 'user_id',
        ignoreDuplicates: false
      })
      .select()
      .single();

    if (error) throw error;

    return data as TokenUsage;
  },

  /**
   * Reset monthly token usage
   */
  async resetMonthlyUsage(userId: string): Promise<TokenUsage> {
    const currentMonth = new Date().toISOString().slice(0, 7) + "-01";

    const { data, error } = await supabase
      .from("user_token_usage")
      .update({
        tokens_used_month: 0,
        last_reset_month: currentMonth,
        updated_at: new Date().toISOString()
      })
      .eq("user_id", userId)
      .select()
      .single();

    if (error) throw error;

    return data as TokenUsage;
  },

  /**
   * Check if user can use tokens (ALWAYS RETURNS TRUE - LIMITS DISABLED)
   */
  async canUseTokens(
    userId: string,
    tokensNeeded: number,
    plan: string = 'free',
    role: string = ''
  ): Promise<{
    allowed: boolean;
    reason?: string;
    usage?: {
      dailyUsed: number;
      dailyLimit: number;
      monthlyUsed: number;
      monthlyLimit: number;
    };
  }> {
    // 🔥 ADMIN MODE - ALWAYS ALLOW
    console.log('[TokenLimit] ⚠️ TOKEN LIMITS DISABLED - Admin mode');
    return {
      allowed: true,
      reason: 'Token limits disabled (Admin mode)',
      usage: {
        dailyUsed: 0,
        dailyLimit: 999999,
        monthlyUsed: 0,
        monthlyLimit: 999999
      }
    };
  },

  /**
   * Increment token usage (DISABLED - No tracking)
   */
  async incrementUsage(userId: string, tokensUsed: number): Promise<void> {
    console.log('[TokenLimit] ⚠️ TOKEN TRACKING DISABLED - Admin mode');
    // No-op - tracking disabled
    return;
  },

  /**
   * Get usage percentage for UI display
   */
  getUsagePercentage(usage: TokenUsage, limits: TokenLimits): {
    dailyPercent: number;
    monthlyPercent: number;
  } {
    return {
      dailyPercent: Math.min(100, Math.round((usage.tokens_used_today / limits.daily) * 100)),
      monthlyPercent: Math.min(100, Math.round((usage.tokens_used_month / limits.monthly) * 100))
    };
  },

  /**
   * Format remaining tokens for display
   */
  formatRemaining(usage: TokenUsage, limits: TokenLimits): {
    dailyRemaining: string;
    monthlyRemaining: string;
  } {
    const dailyRem = Math.max(0, limits.daily - usage.tokens_used_today);
    const monthlyRem = Math.max(0, limits.monthly - usage.tokens_used_month);

    const formatNum = (n: number) => {
      if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
      return n.toString();
    };

    return {
      dailyRemaining: formatNum(dailyRem),
      monthlyRemaining: formatNum(monthlyRem)
    };
  }
};
