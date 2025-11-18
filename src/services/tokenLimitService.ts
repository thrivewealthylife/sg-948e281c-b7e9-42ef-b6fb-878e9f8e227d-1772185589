
import { supabase } from "@/integrations/supabase/client";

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
  vip: {
    daily: 200000,     // ~140-200 chat sessions per day
    monthly: 5000000,  // ~3500-5000 chat sessions per month
    plan: "vip"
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
   */
  getLimitsForPlan(plan: string): TokenLimits {
    const normalizedPlan = plan.toLowerCase().trim();
    return TIER_LIMITS[normalizedPlan] || TIER_LIMITS.free;
  },

  /**
   * Get user's current token usage
   */
  async getTokenUsage(userId: string): Promise<TokenUsage | null> {
    try {
      const { data, error } = await supabase
        .from("user_token_usage")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle();

      if (error) {
        console.error("[TokenLimit] Error fetching token usage:", error);
        // If no record exists, create one
        return await this.initializeTokenUsage(userId);
      }

      if (!data) {
        // No record exists, create one
        return await this.initializeTokenUsage(userId);
      }

      // Check if reset is needed
      const today = new Date().toISOString().split("T")[0];
      const currentMonth = new Date().toISOString().slice(0, 7);

      if (data.last_reset_date !== today) {
        return await this.resetDailyUsage(userId);
      }

      if (data.last_reset_month.slice(0, 7) !== currentMonth) {
        return await this.resetMonthlyUsage(userId);
      }

      return data as TokenUsage;
    } catch (error) {
      console.error("[TokenLimit] Error fetching token usage:", error);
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
   * Reset daily token usage
   */
  async resetDailyUsage(userId: string): Promise<TokenUsage> {
    const today = new Date().toISOString().split("T")[0];

    const { data, error } = await supabase
      .from("user_token_usage")
      .update({
        tokens_used_today: 0,
        last_reset_date: today,
        updated_at: new Date().toISOString()
      })
      .eq("user_id", userId)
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
   * Check if user can use tokens
   */
  async canUseTokens(
    userId: string,
    requestedTokens: number,
    userPlan: string
  ): Promise<{ allowed: boolean; reason?: string; usage?: TokenUsage }> {
    try {
      const usage = await this.getTokenUsage(userId);
      if (!usage) {
        return { allowed: false, reason: "Unable to fetch token usage" };
      }

      const limits = this.getLimitsForPlan(userPlan);

      // Check daily limit
      const wouldExceedDaily = usage.tokens_used_today + requestedTokens > limits.daily;
      if (wouldExceedDaily) {
        return {
          allowed: false,
          reason: `Daily token limit reached (${limits.daily} tokens). Resets tomorrow.`,
          usage
        };
      }

      // Check monthly limit
      const wouldExceedMonthly = usage.tokens_used_month + requestedTokens > limits.monthly;
      if (wouldExceedMonthly) {
        return {
          allowed: false,
          reason: `Monthly token limit reached (${limits.monthly} tokens). Resets next month.`,
          usage
        };
      }

      return { allowed: true, usage };
    } catch (error) {
      console.error("[TokenLimit] Error checking token allowance:", error);
      return { allowed: false, reason: "Error checking token limits" };
    }
  },

  /**
   * Increment token usage after successful API call
   */
  async incrementUsage(userId: string, tokensUsed: number): Promise<boolean> {
    try {
      const usage = await this.getTokenUsage(userId);
      if (!usage) return false;

      const { error } = await supabase
        .from("user_token_usage")
        .update({
          tokens_used_today: usage.tokens_used_today + tokensUsed,
          tokens_used_month: usage.tokens_used_month + tokensUsed,
          updated_at: new Date().toISOString()
        })
        .eq("user_id", userId);

      if (error) throw error;

      return true;
    } catch (error) {
      console.error("[TokenLimit] Error incrementing usage:", error);
      return false;
    }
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
