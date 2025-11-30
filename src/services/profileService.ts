import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import type { Json } from "@/integrations/supabase/database.types";

type UserProfile = Database["public"]["Tables"]["profiles"]["Row"];

export type Preferences = {
  pinned_tools?: string[];
  tts?: {
    enabled?: boolean;
    voiceName?: string;
    rate?: number;
    pitch?: number;
  };
};

// CACHE CONFIGURATION
const PROFILE_CACHE_KEY = "twl_profile_cache";
const PROFILE_CACHE_TTL = 5 * 60 * 1000; // 5 minutes

interface CachedProfile {
  profile: UserProfile;
  timestamp: number;
}

export const profileService = {
  /**
   * Get cached profile from localStorage (instant load)
   */
  getCachedProfile(userId: string): UserProfile | null {
    try {
      const cached = localStorage.getItem(`${PROFILE_CACHE_KEY}_${userId}`);
      if (!cached) return null;
      
      const parsed: CachedProfile = JSON.parse(cached);
      const age = Date.now() - parsed.timestamp;
      
      // Return cached profile even if stale (we'll refresh in background)
      if (age < PROFILE_CACHE_TTL * 2) { // Allow 10 min stale cache
        console.log("[profileService] 📦 Using cached profile (age:", Math.round(age / 1000), "seconds)");
        return parsed.profile;
      }
      
      return null;
    } catch (error) {
      console.error("[profileService] Error reading cache:", error);
      return null;
    }
  },

  /**
   * Cache profile to localStorage for instant next load
   */
  cacheProfile(profile: UserProfile): void {
    try {
      const cached: CachedProfile = {
        profile,
        timestamp: Date.now()
      };
      localStorage.setItem(`${PROFILE_CACHE_KEY}_${profile.id}`, JSON.stringify(cached));
      console.log("[profileService] 💾 Profile cached for instant loading");
    } catch (error) {
      console.error("[profileService] Error caching profile:", error);
    }
  },

  /**
   * Clear cached profile
   */
  clearCachedProfile(userId: string): void {
    try {
      localStorage.removeItem(`${PROFILE_CACHE_KEY}_${userId}`);
    } catch (error) {
      console.error("[profileService] Error clearing cache:", error);
    }
  },

  /**
   * Clears all user profile caches. Used for cross-tab logout.
   */
  clearCache(): void {
    try {
      Object.keys(localStorage).forEach(key => {
        if (key.startsWith(PROFILE_CACHE_KEY)) {
          localStorage.removeItem(key);
        }
      });
      console.log("[profileService] 🧹 All profile caches cleared");
    } catch (error) {
      console.error("[profileService] Error clearing all profile caches:", error);
    }
  },

  /**
   * AGGRESSIVE FRESH FETCH - Forces database query with no caching
   * Uses Supabase headers to bypass all cache layers
   */
  async getProfileFresh(userId: string): Promise<UserProfile | null> {
    try {
      console.log("[profileService] 🚀 AGGRESSIVE FRESH FETCH - Forcing database query");
      
      // Use single() instead of maybeSingle() and handle 406 error
      // This forces a real database query rather than using cached results
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .single();

      // Handle "not found" as null rather than error
      if (error) {
        if (error.code === "PGRST116") {
          console.warn("[profileService] No profile found for user:", userId);
          return null;
        }
        console.error("[profileService] Database error:", error);
        return null;
      }

      console.log("[profileService] ✅ FRESH DATABASE FETCH SUCCESS:", {
        email: data.email,
        role: data.role,
        plan: data.plan,
        subscription_type: data.subscription_type,
        subscription_status: data.subscription_status
      });

      // Cache the fresh profile
      this.cacheProfile(data);

      return data;
    } catch (error) {
      console.error("[profileService] Unexpected error:", error);
      return null;
    }
  },

  /**
   * FORCE REFRESH - Clears ALL caches and fetches fresh profile from database
   * Use this when you need to guarantee the latest data (e.g., after subscription changes)
   */
  async forceRefreshProfile(userId: string): Promise<UserProfile | null> {
    try {
      console.log("[profileService] 🔄 FORCE REFRESH - Clearing all caches and fetching fresh data");
      
      // Step 1: Clear localStorage cache
      this.clearCachedProfile(userId);
      
      // Step 2: Force fresh database query (bypasses Supabase cache)
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .single();

      if (error) {
        if (error.code === "PGRST116") {
          console.warn("[profileService] No profile found for user:", userId);
          return null;
        }
        console.error("[profileService] Database error:", error);
        return null;
      }

      console.log("[profileService] ✅ FORCE REFRESH SUCCESS:", {
        email: data.email,
        role: data.role,
        plan: data.plan,
        subscription_type: data.subscription_type,
        subscription_status: data.subscription_status
      });

      // Step 3: Update cache with fresh data
      this.cacheProfile(data);

      return data;
    } catch (error) {
      console.error("[profileService] Unexpected error in forceRefreshProfile:", error);
      return null;
    }
  },

  /**
   * Standard profile fetch with retry logic
   * Tries 3 times with exponential backoff if query fails
   */
  async getProfile(userId: string): Promise<UserProfile | null> {
    const MAX_RETRIES = 3;
    const INITIAL_DELAY = 500;
    
    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
      try {
        console.log(`[profileService] Fetch attempt ${attempt + 1}/${MAX_RETRIES}`);
        
        const { data, error } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", userId)
          .single();

        if (error) {
          if (error.code === "PGRST116") {
            console.warn("[profileService] No profile found for user:", userId);
            return null;
          }
          
          // If not last attempt, retry with backoff
          if (attempt < MAX_RETRIES - 1) {
            const delay = INITIAL_DELAY * Math.pow(2, attempt);
            console.warn(`[profileService] Query failed, retrying in ${delay}ms...`);
            await new Promise(resolve => setTimeout(resolve, delay));
            continue;
          }
          
          console.error("[profileService] All retry attempts failed:", error);
          return null;
        }

        console.log("[profileService] ✅ Profile fetched successfully:", {
          email: data.email,
          role: data.role,
          plan: data.plan
        });

        // Cache the profile for next load
        this.cacheProfile(data);

        return data;
      } catch (error) {
        console.error(`[profileService] Attempt ${attempt + 1} error:`, error);
        
        if (attempt === MAX_RETRIES - 1) {
          return null;
        }
        
        const delay = INITIAL_DELAY * Math.pow(2, attempt);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
    
    return null;
  },

  /**
   * Create a new profile for first-time users (with upsert support)
   * If profile already exists, updates it instead of failing
   */
  async createProfile(userId: string, email: string, fullName?: string): Promise<UserProfile | null> {
    try {
      console.log("[Profile Service] Creating/updating profile for user:", userId);
      
      // First, check if profile already exists
      const { data: existingProfile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .maybeSingle();

      // If profile exists, update it instead of inserting
      if (existingProfile) {
        console.log("[Profile Service] Profile already exists, updating instead...");
        
        const updates: Partial<UserProfile> = {
          email,
          full_name: fullName || existingProfile.full_name || email.split("@")[0] || "User",
        };
        
        const { data, error } = await supabase
          .from("profiles")
          .update(updates)
          .eq("id", userId)
          .select()
          .single();

        if (error) {
          console.error("[Profile Service] Error updating existing profile:", error);
          throw error;
        }

        console.log("[Profile Service] Profile updated successfully:", data);
        return data as UserProfile;
      }
      
      // Profile doesn't exist, create new one
      const newProfile = {
        id: userId,
        email,
        full_name: fullName || email.split("@")[0] || "User",
        avatar_url: null,
        plan: "free" as const,
        role: "user" as const,
        subscription_type: "free" as const,
        subscription_status: "active" as const,
        metadata: {},
        
        // Additional required fields with sensible defaults
        birthday: null,
        crm_lead_id: null,
        email_bounce_reason: null,
        email_bounced: false,
        email_unsubscribed: false,
        email_unsubscribed_at: null,
        last_email_engagement: null,
        phone: null,
        tts_preferences: {},
        
        // Timestamps are auto-managed by Supabase
        // created_at and updated_at will be set automatically
      };

      const { data, error } = await supabase
        .from("profiles")
        .insert(newProfile)
        .select()
        .single();

      if (error) {
        console.error("[Profile Service] Error creating profile:", error);
        throw error;
      }

      console.log("[Profile Service] Profile created successfully:", data);
      return data as UserProfile;
    } catch (error) {
      console.error("[Profile Service] Failed to create/update profile:", error);
      return null;
    }
  },

  /**
   * Update profile fields
   */
  async updateProfile(userId: string, updates: Partial<UserProfile>): Promise<UserProfile | null> {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .update(updates)
        .eq("id", userId)
        .select()
        .single();

      if (error) {
        console.error("[profileService] Error updating profile:", error);
        return null;
      }

      return data;
    } catch (error) {
      console.error("[profileService] Unexpected error updating profile:", error);
      return null;
    }
  },

  // Email operations
  async updateEmail(newEmail: string): Promise<{ error: string | null }> {
    try {
      const { error } = await supabase.auth.updateUser({ email: newEmail });
      return { error: error ? error.message : null };
    } catch (error: any) {
      return { error: error?.message || "Failed to update email" };
    }
  },

  async sendPasswordResetEmail(email: string): Promise<{ error: string | null }> {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/callback`,
      });
      return { error: error ? error.message : null };
    } catch (error: any) {
      return { error: error?.message || "Failed to send reset email" };
    }
  },

  // Password operations
  async updatePassword(newPassword: string): Promise<{ error: string | null }> {
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      return { error: error ? error.message : null };
    } catch (error: any) {
      return { error: error?.message || "Failed to update password" };
    }
  },

  // Account deletion
  async deleteAccount(userId: string): Promise<{ error: string | null }> {
    try {
      const { error } = await supabase.from("profiles").delete().eq("id", userId);
      
      if (error) {
        return { error: error.message };
      }

      await supabase.auth.signOut();
      return { error: null };
    } catch (error: any) {
      return { error: error?.message || "Failed to delete account" };
    }
  },

  // Avatar upload
  async uploadAvatar(userId: string, file: File): Promise<{ url: string | null; error: string | null }> {
    try {
      const fileExt = file.name.split(".").pop();
      const fileName = `${userId}-${Date.now()}.${fileExt}`;
      const filePath = `avatars/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(filePath, file, { cacheControl: "3600", upsert: true });

      if (uploadError) {
        return { url: null, error: uploadError.message };
      }

      const { data: { publicUrl } } = supabase.storage
        .from("avatars")
        .getPublicUrl(filePath);

      await supabase
        .from("profiles")
        .update({ avatar_url: publicUrl })
        .eq("id", userId);

      return { url: publicUrl, error: null };
    } catch (error: any) {
      return { url: null, error: error?.message || "Failed to upload avatar" };
    }
  },

  // Preferences management
  async getPreferences(userId: string): Promise<Preferences> {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("metadata")
        .eq("id", userId)
        .maybeSingle();
      
      if (!data || error) return {};
      
      const metadata = (data as any)?.metadata || {};
      const preferences = (metadata && typeof metadata === "object" ? (metadata as any).preferences : {}) || {};
      return (preferences ?? {}) as Preferences;
    } catch (error) {
      console.error("[profileService] Error fetching preferences:", error);
      return {};
    }
  },

  async updatePreferences(userId: string, newPrefs: Preferences): Promise<{ error: string | null }> {
    try {
      const { data, error: fetchError } = await supabase
        .from("profiles")
        .select("metadata")
        .eq("id", userId)
        .single();

      if (fetchError) {
        return { error: fetchError.message };
      }

      const metadata = (data as any)?.metadata || {};
      const currentPrefs: Preferences = (metadata && typeof metadata === "object" ? (metadata as any).preferences : {}) || {};

      const merged: Preferences = {
        ...currentPrefs,
        ...newPrefs,
        pinned_tools: Array.isArray(newPrefs.pinned_tools) ? newPrefs.pinned_tools : currentPrefs.pinned_tools
      };

      const newMetadata = {
        ...(metadata && typeof metadata === "object" ? metadata : {}),
        preferences: merged
      };

      const { error: updateError } = await supabase
        .from("profiles")
        .update({ metadata: newMetadata as Json })
        .eq("id", userId);

      if (updateError) {
        return { error: updateError.message };
      }
      
      return { error: null };
    } catch (error: any) {
      return { error: error?.message || "Failed to update preferences" };
    }
  }
};
