import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import type { Json } from "@/integrations/supabase/database.types";
import { 
  isHardcodedAdmin,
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

// Simple email-based cache (avoid UUID complexity)
const profileCache = new Map<string, { profile: Profile; timestamp: number }>();
const CACHE_TTL = 300000; // 5 minutes

/**
 * SIMPLIFIED: Check if email is admin using the admin whitelist
 * This delegates to the centralized admin whitelist system
 */
function isAdminEmail(email: string | null | undefined): boolean {
  return isHardcodedAdmin(email);
}

export const profileService = {
  /**
   * SIMPLIFIED: Get profile by EMAIL (not UUID)
   * This is now the PRIMARY lookup method
   */
  async getProfileByEmail(email: string): Promise<Profile | null> {
    try {
      console.log("[ProfileService] 📧 Looking up profile by email:", email);
      
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("email", email)
        .maybeSingle();

      if (error) {
        console.error("[ProfileService] ❌ Email lookup error:", error);
        return null;
      }

      if (data) {
        console.log("[ProfileService] ✅ Profile found by email");
        
        // Auto-repair admin if needed
        if (isAdminEmail(data.email)) {
          return await this.ensureAdminProfile(data);
        }
        
        return data;
      }

      console.log("[ProfileService] ℹ️ No profile found for email:", email);
      return null;
    } catch (error) {
      console.error("[ProfileService] ❌ Unexpected error in getProfileByEmail:", error);
      return null;
    }
  },

  /**
   * SIMPLIFIED: Get profile (tries email first, then UUID)
   * This eliminates the UUID-only dependency
   * 
   * CRITICAL: Admin profiles are NEVER cached and ALWAYS repaired
   */
  async getProfile(userId: string): Promise<UserProfile | null> {
    try {
      console.log("[ProfileService] 🔍 Looking up profile for userId:", userId);
      
      // Try UUID lookup first (standard flow)
      const { data: uuidProfile, error: uuidError } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .maybeSingle();

      if (uuidProfile) {
        console.log("[ProfileService] ✅ Profile found by UUID", {
          email: uuidProfile.email,
          role: uuidProfile.role,
          plan: uuidProfile.plan,
          isAdmin: isAdminEmail(uuidProfile.email)
        });
        
        // CRITICAL: Auto-repair admin SYNCHRONOUSLY before returning
        // This prevents race conditions with stale profile data
        if (isAdminEmail(uuidProfile.email)) {
          console.log("[ProfileService] 🚀 Admin detected - forcing synchronous repair");
          const repairedProfile = await this.ensureAdminProfile(uuidProfile);
          console.log("[ProfileService] ✅ Admin profile repaired and ready:", {
            role: repairedProfile.role,
            plan: repairedProfile.plan
          });
          return repairedProfile;
        }
        
        return uuidProfile;
      }

      // UUID lookup failed - try email lookup as fallback
      console.log("[ProfileService] ⚠️ UUID lookup failed, trying email fallback...");
      
      // Get email from auth.users
      const { data: { user } } = await supabase.auth.getUser();
      if (!user?.email) {
        console.log("[ProfileService] ❌ No email available for fallback");
        return null;
      }

      // Try email-based lookup
      const emailProfile = await this.getProfileByEmail(user.email);
      
      if (emailProfile && emailProfile.id !== userId) {
        // Profile exists but UUID mismatch - fix the UUID
        console.log("[ProfileService] 🔧 Fixing UUID mismatch...");
        const { data: fixedProfile } = await supabase
          .from("profiles")
          .update({ id: userId })
          .eq("email", user.email)
          .select()
          .single();
          
        return fixedProfile || emailProfile;
      }

      return emailProfile;
    } catch (error) {
      console.error("[ProfileService] ❌ Unexpected error in getProfile:", error);
      return null;
    }
  },

  /**
   * SIMPLIFIED: Ensure admin profile is correct
   * This is the ONLY admin repair function needed
   * 
   * CRITICAL: ALWAYS repairs admin profiles, no quick-exit check
   * This prevents race conditions where broken profiles are used before repair
   */
  async ensureAdminProfile(profile: Profile): Promise<Profile> {
    // Get expected values from admin whitelist
    const expectedRole = getAdminRoleOverride(profile.email);
    const expectedPlan = getAdminPlanOverride(profile.email);
    
    // REMOVED: Quick exit check that caused race conditions
    // ALWAYS repair to ensure consistency
    
    console.log("[ProfileService] 🔧 Ensuring admin profile is correct...", {
      email: profile.email,
      currentRole: profile.role,
      expectedRole,
      currentPlan: profile.plan,
      expectedPlan,
      needsRepair: profile.role !== expectedRole || profile.plan !== expectedPlan
    });
    
    try {
      const { data, error } = await supabase
        .from("profiles")
        .update({
          role: expectedRole || "owner",
          plan: expectedPlan || "lifetime",
          subscription_type: expectedPlan || "lifetime",
          subscription_status: "active",
          is_super_admin: true,
          updated_at: new Date().toISOString() // Force timestamp update
        })
        .eq("id", profile.id)
        .select()
        .single();

      if (error) {
        console.error("[ProfileService] ❌ Admin repair failed:", error);
        return profile;
      }

      console.log("[ProfileService] ✅ Admin profile ensured:", {
        role: data.role,
        plan: data.plan,
        wasRepaired: profile.role !== data.role || profile.plan !== data.plan
      });
      
      return data || profile;
    } catch (error) {
      console.error("[ProfileService] ❌ Unexpected error repairing admin:", error);
      return profile;
    }
  },

  /**
   * SIMPLIFIED: Create profile (supports both new and existing users)
   */
  async createProfile(userId: string, email: string, fullName?: string): Promise<UserProfile | null> {
    try {
      console.log("[ProfileService] 📝 Creating profile for:", email);
      
      // Check if profile already exists by email
      const existingProfile = await this.getProfileByEmail(email);
      
      if (existingProfile) {
        console.log("[ProfileService] ℹ️ Profile already exists, updating UUID if needed...");
        
        if (existingProfile.id !== userId) {
          // Fix UUID mismatch
          const { data } = await supabase
            .from("profiles")
            .update({ 
              id: userId,
              full_name: fullName || existingProfile.full_name 
            })
            .eq("email", email)
            .select()
            .single();
            
          return data || existingProfile;
        }
        
        return existingProfile;
      }

      // Create new profile - use admin whitelist to determine role/plan
      const isAdmin = isAdminEmail(email);
      const adminRole = getAdminRoleOverride(email);
      const adminPlan = getAdminPlanOverride(email);
      
      const newProfile = {
        id: userId,
        email,
        full_name: fullName || email.split("@")[0] || "User",
        avatar_url: null,
        plan: isAdmin ? (adminPlan || "lifetime") : "free",
        role: isAdmin ? (adminRole || "owner") : "user",
        subscription_type: isAdmin ? (adminPlan || "lifetime") : "free",
        subscription_status: "active",
        is_super_admin: isAdmin,
        metadata: {},
        birthday: null,
        crm_lead_id: null,
        email_bounce_reason: null,
        email_bounced: false,
        email_unsubscribed: false,
        email_unsubscribed_at: null,
        last_email_engagement: null,
        phone: null,
        tts_preferences: {},
      };

      const { data, error } = await supabase
        .from("profiles")
        .insert(newProfile)
        .select()
        .single();

      if (error) {
        console.error("[ProfileService] ❌ Create profile error:", error);
        return null;
      }

      console.log("[ProfileService] ✅ Profile created:", isAdmin ? "ADMIN" : "USER");
      return data;
    } catch (error) {
      console.error("[ProfileService] ❌ Unexpected error creating profile:", error);
      return null;
    }
  },

  /**
   * Force refresh profile bypassing cache
   */
  async forceRefreshProfile(userId: string): Promise<Profile | null> {
    console.log("[ProfileService] 🔄 Force refreshing profile...");
    return await this.getProfile(userId);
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
        console.error("[ProfileService] ❌ Update error:", error);
        return null;
      }

      return data;
    } catch (error) {
      console.error("[ProfileService] ❌ Unexpected error updating profile:", error);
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
      console.error("[ProfileService] ❌ Get preferences error:", error);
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
  },

  // Clear cache helpers (kept for compatibility)
  clearCachedProfile(_userId: string): void {
    // No-op in simplified version
  },

  clearCache(): void {
    profileCache.clear();
  },

  getCachedProfile(_userId: string): Profile | null {
    return null; // No caching in simplified version
  },

  // Compatibility aliases
  getProfileFresh(userId: string): Promise<UserProfile | null> {
    return this.getProfile(userId);
  },

  ensureAdminHasLifetimePlan(_userId: string, _role: string | null, _currentPlan: string | null): Promise<boolean> {
    // This is now handled automatically in ensureAdminProfile
    return Promise.resolve(true);
  },

  autoRepairAdminProfile(profile: Profile): Promise<Profile> {
    return this.ensureAdminProfile(profile);
  }
};
