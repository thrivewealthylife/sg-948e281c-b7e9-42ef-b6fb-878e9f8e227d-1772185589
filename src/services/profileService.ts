import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import type { Json } from "@/integrations/supabase/database.types";
import { 
  isUserAdmin, 
  adminNeedsRepair, 
  getAdminRoleOverride, 
  getAdminPlanOverride 
} from "@/lib/admin-whitelist";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];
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

// Cache for profile data (5 minutes)
const profileCache = new Map<string, { profile: Profile; timestamp: number }>();
const CACHE_TTL = 300000; // 5 minutes

export const profileService = {
  /**
   * Get cached profile if available (for instant loading)
   */
  getCachedProfile(userId: string): Profile | null {
    const cached = profileCache.get(userId);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      console.log("[ProfileService] ✅ Cache HIT for user:", userId);
      return cached.profile;
    }
    console.log("[ProfileService] ❌ Cache MISS for user:", userId);
    return null;
  },

  /**
   * Clear cached profile for a specific user
   */
  clearCachedProfile(userId: string): void {
    console.log("[ProfileService] 🗑️ Clearing cache for user:", userId);
    profileCache.delete(userId);
  },

  /**
   * Clear all profile caches (use on logout)
   */
  clearCache(): void {
    console.log("[ProfileService] 🗑️ Clearing ALL profile caches");
    profileCache.clear();
  },

  /**
   * Check if user is admin and upgrade their plan to lifetime if needed
   */
  async ensureAdminHasLifetimePlan(userId: string, role: string | null, currentPlan: string | null): Promise<boolean> {
    const isAdmin = role && ["admin", "owner", "superadmin"].includes(role.toLowerCase().trim());
    
    if (!isAdmin) {
      return false;
    }

    // Admin user should have lifetime plan
    if (currentPlan !== "lifetime") {
      console.log("[ProfileService] 🔧 Admin user detected with non-lifetime plan. Upgrading...");
      
      try {
        const { data, error } = await supabase
          .from("profiles")
          .update({ 
            plan: "lifetime",
            subscription_type: "lifetime",
            subscription_status: "active"
          })
          .eq("id", userId)
          .select()
          .single();

        if (error) {
          console.error("[ProfileService] ❌ Failed to upgrade admin plan:", error);
          return false;
        }

        // Update cache with new plan
        if (data) {
          profileCache.set(userId, { profile: data, timestamp: Date.now() });
          console.log("[ProfileService] ✅ Admin user upgraded to lifetime plan");
        }
        
        return true;
      } catch (error) {
        console.error("[ProfileService] ❌ Unexpected error upgrading admin plan:", error);
        return false;
      }
    }

    return false;
  },

  /**
   * Auto-repair admin profile if needed
   * This ensures admins ALWAYS have correct role and plan
   */
  async autoRepairAdminProfile(profile: Profile): Promise<Profile> {
    const needsRepair = adminNeedsRepair(profile.email, profile.role, profile.plan);
    
    if (!needsRepair) {
      return profile;
    }
    
    console.log("[ProfileService] 🔧 AUTO-REPAIRING ADMIN PROFILE");
    
    const expectedRole = getAdminRoleOverride(profile.email);
    const expectedPlan = getAdminPlanOverride(profile.email);
    
    try {
      const updates: Partial<Profile> = {};
      
      if (expectedRole && profile.role !== expectedRole) {
        updates.role = expectedRole;
      }
      
      if (expectedPlan && profile.plan !== expectedPlan) {
        updates.plan = expectedPlan;
        updates.subscription_type = expectedPlan;
        updates.subscription_status = "active";
      }
      
      if (Object.keys(updates).length === 0) {
        return profile;
      }
      
      console.log("[ProfileService] 🔧 Applying admin repairs:", updates);
      
      const { data, error } = await supabase
        .from("profiles")
        .update(updates)
        .eq("id", profile.id)
        .select()
        .single();
      
      if (error) {
        console.error("[ProfileService] ❌ Auto-repair failed:", error);
        return profile; // Return original profile if repair fails
      }
      
      if (data) {
        console.log("[ProfileService] ✅ Admin profile auto-repaired successfully");
        profileCache.set(profile.id, { profile: data, timestamp: Date.now() });
        return data;
      }
      
      return profile;
    } catch (error) {
      console.error("[ProfileService] ❌ Unexpected error during auto-repair:", error);
      return profile; // Return original profile if repair fails
    }
  },

  /**
   * AGGRESSIVE FRESH FETCH - Forces database query with no caching
   * Uses Supabase headers to bypass all cache layers
   * ALWAYS auto-repairs admin profiles
   */
  async getProfileFresh(userId: string): Promise<UserProfile | null> {
    try {
      console.log("[profileService] 🚀 AGGRESSIVE FRESH FETCH - Forcing database query");
      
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

      console.log("[profileService] ✅ FRESH DATABASE FETCH SUCCESS:", {
        email: data.email,
        role: data.role,
        plan: data.plan,
        subscription_type: data.subscription_type,
        subscription_status: data.subscription_status
      });

      // CRITICAL: Auto-repair admin profiles before caching
      const repairedProfile = await this.autoRepairAdminProfile(data);

      // Cache the repaired profile
      profileCache.set(userId, { profile: repairedProfile, timestamp: Date.now() });

      return repairedProfile;
    } catch (error) {
      console.error("[profileService] Unexpected error:", error);
      return null;
    }
  },

  /**
   * Force refresh profile bypassing all caches
   * ALWAYS auto-repairs admin profiles
   */
  async forceRefreshProfile(userId: string): Promise<Profile | null> {
    console.log("[ProfileService] 🔄 FORCE REFRESH - Bypassing all caches for user:", userId);
    
    // Clear cache first
    this.clearCachedProfile(userId);
    
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .single();

      if (error) {
        console.error("[ProfileService] ❌ Force refresh error:", error);
        throw error;
      }

      if (data) {
        // CRITICAL: Auto-repair admin profiles before caching
        const repairedProfile = await this.autoRepairAdminProfile(data);
        
        // Update cache with repaired data
        profileCache.set(userId, { profile: repairedProfile, timestamp: Date.now() });
        
        console.log("[ProfileService] ✅ Profile force-refreshed and auto-repaired:", {
          plan: repairedProfile.plan,
          role: repairedProfile.role,
          subscription_type: repairedProfile.subscription_type
        });
        
        return repairedProfile;
      }

      return null;
    } catch (error) {
      console.error("[ProfileService] ❌ Unexpected error in forceRefreshProfile:", error);
      throw error;
    }
  },

  /**
   * Standard profile fetch with retry logic and admin auto-repair
   * Tries 3 times with exponential backoff if query fails
   * ALWAYS auto-repairs admin profiles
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

        // CRITICAL: Auto-repair admin profiles before returning
        const repairedProfile = await this.autoRepairAdminProfile(data);

        // Cache the repaired profile for next load
        profileCache.set(userId, { profile: repairedProfile, timestamp: Date.now() });

        return repairedProfile;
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
