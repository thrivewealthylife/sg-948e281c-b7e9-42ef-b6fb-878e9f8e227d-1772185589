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
    provider?: "browser" | "openai" | "elevenlabs";
    voiceName?: string;
    rate?: number;
    pitch?: number;
  };
};

const SUPER_ADMIN_DUMMY_ID = "00000000-0000-0000-0000-000000000000";

// Simple email-based cache (avoid UUID complexity)
const profileCache = new Map<string, { profile: Profile; timestamp: number }>();
const CACHE_TTL = 600000; // 10 minutes (was 5 minutes)

// Cache for user preferences
const preferencesCache = new Map<string, Preferences>();

// 🚀 PERFORMANCE: Request deduplication to prevent duplicate fetches
const pendingRequests = new Map<string, Promise<Profile | null>>();

// 🔥 CRITICAL: Global cache invalidation to force fresh fetches after webhook updates
let globalCacheVersion = 0;

// 🚀 OPTIMIZATION: Add session storage as fallback cache layer
function getSessionStorageCache(email: string): Profile | null {
  if (typeof window === 'undefined') return null;
  
  try {
    const cached = sessionStorage.getItem(`profile_${email}`);
    if (!cached) return null;
    
    const parsed = JSON.parse(cached);
    if (parsed.timestamp && (Date.now() - parsed.timestamp < 60000)) { // 1 minute
      console.log("[ProfileService] ⚡ Using session storage cache");
      return parsed.profile;
    }
  } catch (error) {
    console.warn("[ProfileService] Session storage cache error:", error);
  }
  
  return null;
}

function setSessionStorageCache(email: string, profile: Profile) {
  if (typeof window === 'undefined') return;
  
  try {
    sessionStorage.setItem(`profile_${email}`, JSON.stringify({
      profile,
      timestamp: Date.now()
    }));
  } catch (error) {
    console.warn("[ProfileService] Session storage write error:", error);
  }
}

/**
 * SIMPLIFIED: Check if email is admin using the admin whitelist
 * This delegates to the centralized admin whitelist system
 */
function isAdminEmail(email: string | null | undefined): boolean {
  return isHardcodedAdmin(email);
}

/**
 * Normalize userId before any write to the profiles table.
 * This prevents using the synthetic super-admin dummy ID for persistence.
 */
async function normalizeUserIdForWrite(userId: string): Promise<string | null> {
  if (userId && userId !== SUPER_ADMIN_DUMMY_ID) {
    return userId;
  }

  console.warn("[ProfileService] ⚠️ normalizeUserIdForWrite: Detected dummy or empty userId, resolving real user from auth...", {
    incomingUserId: userId,
  });

  try {
    const { data, error } = await supabase.auth.getUser();

    if (error || !data?.user) {
      console.error("[ProfileService] ❌ Failed to resolve real user from auth in normalizeUserIdForWrite:", {
        error,
      });
      return null;
    }

    console.log("[ProfileService] ✅ Resolved real userId from auth:", data.user.id);

    return data.user.id;
  } catch (err) {
    console.error("[ProfileService] ❌ Unexpected error in normalizeUserIdForWrite:", err);
    return null;
  }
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
   * 🚀 OPTIMIZED: Get profile with multi-layer caching and parallel queries
   */
  async getProfile(userId: string): Promise<UserProfile | null> {
    const currentCacheVersion = globalCacheVersion;
    
    // 🚀 LAYER 1: Check session storage cache first (fastest)
    const { data: { user } } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }));
    if (user?.email) {
      const sessionCached = getSessionStorageCache(user.email);
      if (sessionCached) {
        return sessionCached;
      }
    }
    
    // 🚀 LAYER 2: Check if we have a pending request (deduplicate)
    if (pendingRequests.has(userId)) {
      console.log("[ProfileService] ⚡ Reusing pending request");
      const existingRequest = pendingRequests.get(userId);
      return await existingRequest!;
    }

    // Create new request and store it
    const request = this._getProfileInternal(userId);
    pendingRequests.set(userId, request);

    try {
      const result = await request;
      
      // Cache in session storage for ultra-fast subsequent loads
      if (result && user?.email) {
        setSessionStorageCache(user.email, result);
      }
      
      return result;
    } finally {
      pendingRequests.delete(userId);
    }
  },

  /**
   * 🚀 OPTIMIZED: Internal profile fetching with parallel UUID and email lookup
   */
  async _getProfileInternal(userId: string): Promise<UserProfile | null> {
    try {
      console.log("[ProfileService] 🔍 Looking up profile for userId:", userId);
      
      // 🚀 OPTIMIZATION: Try both UUID and email lookup in parallel
      const { data: { user } } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }));
      const userEmail = user?.email;
      
      const lookupPromises = [];
      
      // UUID lookup
      lookupPromises.push(
        supabase
          .from("profiles")
          .select("*")
          .eq("id", userId)
          .maybeSingle()
      );
      
      // Email lookup (if available)
      if (userEmail) {
        lookupPromises.push(
          supabase
            .from("profiles")
            .select("*")
            .eq("email", userEmail)
            .maybeSingle()
        );
      }
      
      // Execute queries in parallel
      const results = await Promise.all(lookupPromises);
      const uuidResult = results[0];
      const emailResult = results.length > 1 ? results[1] : null;

      // Check UUID result first
      if (uuidResult.data) {
        console.log("[ProfileService] ✅ Profile found by UUID", {
          email: uuidResult.data.email,
          role: uuidResult.data.role,
          plan: uuidResult.data.plan,
          isAdmin: isAdminEmail(uuidResult.data.email)
        });
        
        if (isAdminEmail(uuidResult.data.email)) {
          return await this.ensureAdminProfile(uuidResult.data);
        }
        
        return uuidResult.data;
      }

      // Fallback to email result
      if (emailResult?.data && userEmail) {
        console.log("[ProfileService] ✅ Profile found by email, fixing UUID...");
        const emailProfile = emailResult.data;
        
        if (emailProfile.id !== userId) {
          // Fix UUID mismatch
          const { data: fixedProfile } = await supabase
            .from("profiles")
            .update({ id: userId })
            .eq("email", userEmail)
            .select()
            .single();
            
          return fixedProfile || emailProfile;
        }
        
        if (isAdminEmail(emailProfile.email)) {
          return await this.ensureAdminProfile(emailProfile);
        }
        
        return emailProfile;
      }

      console.log("[ProfileService] ⚠️ No profile found");
      return null;
    } catch (error) {
      console.error("[ProfileService] ❌ Unexpected error in _getProfileInternal:", error);
      return null;
    }
  },

  /**
   * 🚀 OPTIMIZED: Ensure admin profile with quick-exit check
   * Only repairs when actually needed, preventing unnecessary database writes
   */
  async ensureAdminProfile(profile: Profile): Promise<Profile> {
    const expectedRole = getAdminRoleOverride(profile.email);
    const expectedPlan = getAdminPlanOverride(profile.email);
    
    // 🚀 QUICK EXIT: If already correct, return immediately
    if (profile.role === expectedRole && profile.plan === expectedPlan) {
      console.log("[ProfileService] ⚡ Admin profile already correct, skipping repair");
      return profile;
    }
    
    console.log("[ProfileService] 🔧 Admin profile needs repair:", {
      email: profile.email,
      currentRole: profile.role,
      expectedRole,
      currentPlan: profile.plan,
      expectedPlan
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
          updated_at: new Date().toISOString()
        })
        .eq("id", profile.id)
        .select()
        .single();

      if (error) {
        console.error("[ProfileService] ❌ Admin repair failed:", error);
        return profile;
      }

      console.log("[ProfileService] ✅ Admin profile repaired:", {
        role: data.role,
        plan: data.plan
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
   * 🚀 NEW: Preload profile data for faster subsequent page loads
   */
  async preloadProfile(userId: string): Promise<void> {
    console.log("[ProfileService] 📦 Preloading profile data...");
    try {
      await this.getProfile(userId);
      console.log("[ProfileService] ✅ Profile preloaded");
    } catch (error) {
      console.warn("[ProfileService] ⚠️ Profile preload failed:", error);
    }
  },

  /**
   * 🚀 OPTIMIZED: Force refresh with request deduplication
   */
  async forceRefreshProfile(userId: string): Promise<Profile | null> {
    console.log("[ProfileService] 🔄 Force refreshing profile...");
    // Clear any pending requests first
    pendingRequests.delete(userId);
    return await this.getProfile(userId);
  },

  /**
   * Update profile fields
   */
  async updateProfile(userId: string, updates: Partial<UserProfile>): Promise<UserProfile | null> {
    try {
      console.log("[ProfileService] 🔄 Starting profile update...", {
        userId,
        updates: Object.keys(updates),
        fullNameUpdate: updates.full_name
      });

      const targetUserId = await normalizeUserIdForWrite(userId);
      if (!targetUserId) {
        console.error("[ProfileService] ❌ updateProfile aborted: could not resolve real userId", {
          originalUserId: userId,
        });
        return null;
      }

      console.log("[ProfileService] 🔍 Normalized userId:", {
        original: userId,
        target: targetUserId
      });

      console.log("[ProfileService] 📤 Sending update to Supabase:", {
        userId: targetUserId,
        updates
      });

      const { data, error } = await supabase
        .from("profiles")
        .update({
          ...updates,
          updated_at: new Date().toISOString()
        })
        .eq("id", targetUserId)
        .select()
        .single();

      if (error) {
        console.error("[ProfileService] ❌ Update error:", {
          error,
          code: error.code,
          message: error.message,
          details: error.details,
          hint: error.hint
        });
        return null;
      }

      if (!data) {
        console.error("[ProfileService] ❌ Update returned no data");
        return null;
      }

      console.log("[ProfileService] ✅ Profile updated successfully:", {
        userId: data.id,
        fullName: data.full_name,
        email: data.email
      });

      // Clear cache for this user to force fresh fetch
      pendingRequests.delete(targetUserId);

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
      const targetUserId = await normalizeUserIdForWrite(userId);
      if (!targetUserId) {
        console.error("[ProfileService] ❌ deleteAccount aborted: could not resolve real userId", {
          originalUserId: userId,
        });
        return { error: "Could not resolve real user ID for account deletion" };
      }

      const { error } = await supabase.from("profiles").delete().eq("id", targetUserId);
      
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
      const targetUserId = await normalizeUserIdForWrite(userId);
      if (!targetUserId) {
        console.error("[ProfileService] ❌ uploadAvatar aborted: could not resolve real userId", {
          originalUserId: userId,
        });
        return { url: null, error: "Could not resolve real user ID for avatar upload" };
      }

      const fileExt = file.name.split(".").pop();
      const fileName = `${targetUserId}-${Date.now()}.${fileExt}`;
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
        .eq("id", targetUserId);

      return { url: publicUrl, error: null };
    } catch (error: any) {
      return { url: null, error: error?.message || "Failed to upload avatar" };
    }
  },

  // Preferences management
  async getPreferences(userId: string): Promise<Preferences> {
    try {
      // Normalize ID for reads as well, to avoid using the dummy super-admin ID
      const targetUserId = await normalizeUserIdForWrite(userId);
      if (!targetUserId) {
        console.error("[ProfileService] ❌ getPreferences aborted: could not resolve real userId", {
          originalUserId: userId,
        });
        return { tts: {} };
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("tts_preferences")
        .eq("id", targetUserId)
        .single();

      if (error) {
        // Gracefully handle 'no row' error (PGRST116)
        if ((error as any).code === "PGRST116") {
          console.warn("[ProfileService] ⚠️ No profile row found for user in getPreferences:", {
            userId: targetUserId,
            code: (error as any).code,
            message: (error as any).message,
          });
          // Return default empty preferences instead of throwing
          return { tts: {} };
        }

        console.error("[ProfileService] ❌ Failed to get preferences:", error);
        return { tts: {} };
      }

      console.log("[ProfileService] 📥 Raw tts_preferences from DB:", {
        userId: targetUserId,
        raw: data?.tts_preferences,
      });

      let ttsPrefs: NonNullable<Preferences["tts"]> = {};

      if (data?.tts_preferences) {
        const rawTts = data.tts_preferences;

        if (typeof rawTts === "string") {
          try {
            const parsed = JSON.parse(rawTts);
            if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
              ttsPrefs = parsed;
            }
          } catch (e) {
            console.warn("[ProfileService] Failed to parse TTS preferences string:", e);
            ttsPrefs = {};
          }
        } else if (typeof rawTts === "object" && rawTts !== null && !Array.isArray(rawTts)) {
          const ttsObj = rawTts as any;
          ttsPrefs = {
            enabled: Boolean(ttsObj.enabled),
            provider: (ttsObj.provider as "browser" | "openai" | "elevenlabs") || "browser",
            voiceName: String(ttsObj.voiceName || ""),
            rate: Number(ttsObj.rate) || 1,
            pitch: Number(ttsObj.pitch) || 1,
          };
        }
      }

      const preferences: Preferences = {
        tts: ttsPrefs,
      };

      console.log("[ProfileService] 📥 Retrieved preferences from DB:", {
        userId: targetUserId,
        hasTtsPreferences: !!data?.tts_preferences,
        parsedEnabled: ttsPrefs.enabled,
        parsedProvider: ttsPrefs.provider,
        parsedVoice: ttsPrefs.voiceName,
      });

      return preferences;
    } catch (error) {
      console.error("[ProfileService] ❌ Failed to get preferences (unexpected):", error);
      return { tts: {} };
    }
  },

  async updatePreferences(userId: string, preferences: Partial<Preferences>): Promise<void> {
    try {
      console.log("[ProfileService] 💾 ========== STARTING PREFERENCE SAVE ==========");
      console.log("[ProfileService] 📊 Input data:", { 
        userId, 
        preferences: JSON.stringify(preferences, null, 2),
        hasTts: Boolean(preferences.tts),
        ttsKeys: preferences.tts ? Object.keys(preferences.tts) : []
      });

      const targetUserId = await normalizeUserIdForWrite(userId);
      if (!targetUserId) {
        console.error("[ProfileService] ❌ updatePreferences aborted: could not resolve real userId", {
          originalUserId: userId,
        });
        throw new Error("Could not resolve real user ID for updating preferences");
      }

      if (!preferences.tts) {
        console.log("[ProfileService] ⚠️ No TTS preferences provided, exiting");
        return;
      }

      // Build TTS preferences object with explicit defaults
      console.log("[ProfileService] 🔨 Building TTS preferences object...");
      const ttsPrefs = {
        enabled: Boolean(preferences.tts.enabled),
        provider: preferences.tts.provider || "browser",
        voiceName: preferences.tts.voiceName || "",
        rate: Number(preferences.tts.rate) || 1,
        pitch: Number(preferences.tts.pitch) || 1
      };

      console.log("[ProfileService] ✅ TTS object built:", JSON.stringify(ttsPrefs, null, 2));
      console.log("[ProfileService] 🔍 Type checks:", {
        enabledType: typeof ttsPrefs.enabled,
        providerType: typeof ttsPrefs.provider,
        voiceNameType: typeof ttsPrefs.voiceName,
        rateType: typeof ttsPrefs.rate,
        pitchType: typeof ttsPrefs.pitch
      });

      // Perform the database update
      console.log("[ProfileService] 🔄 ========== EXECUTING DATABASE UPDATE ==========");
      console.log("[ProfileService] 📤 Sending to Supabase:", {
        table: "profiles",
        operation: "update",
        userId: targetUserId,
        originalUserId: userId,
        payload: { tts_preferences: ttsPrefs }
      });
      
      const updatePayload = { 
        tts_preferences: ttsPrefs as unknown as Json,
        updated_at: new Date().toISOString()
      };
      
      console.log("[ProfileService] 📋 Final update payload:", JSON.stringify(updatePayload, null, 2));

      const { data, error } = await supabase
        .from("profiles")
        .update(updatePayload)
        .eq("id", targetUserId)
        .select("tts_preferences");

      console.log("[ProfileService] 📥 Database response received");

      if (error) {
        console.error("[ProfileService] ❌ ========== DATABASE ERROR ==========");
        console.error("[ProfileService] ❌ Error object:", error);
        console.error("[ProfileService] ❌ Error message:", error.message);
        console.error("[ProfileService] ❌ Error details:", error.details);
        console.error("[ProfileService] ❌ Error hint:", error.hint);
        console.error("[ProfileService] ❌ Error code:", error.code);
        console.error("[ProfileService] ❌ Full error JSON:", JSON.stringify(error, null, 2));
        throw error;
      }

      if (!data || (Array.isArray(data) && data.length === 0)) {
        console.error("[ProfileService] ❌ ========== NO DATA RETURNED ==========");
        console.error("[ProfileService] ❌ Database update succeeded but returned no data");
        // Do not throw here; preferences are most likely saved even if PostgREST returns empty
      } else {
        console.log("[ProfileService] ✅ ========== DATABASE SUCCESS ==========");
        console.log("[ProfileService] ✅ Data returned:", JSON.stringify(data, null, 2));
      }

      // Update cache
      const cacheKey = `preferences_${targetUserId}`;
      const newCachedPrefs: Preferences = {
        tts: ttsPrefs
      };
      
      console.log("[ProfileService] 💾 Updating cache...", {
        cacheKey,
        originalUserId: userId
      });
      preferencesCache.set(cacheKey, newCachedPrefs);
      console.log("[ProfileService] ✅ Cache updated with key:", cacheKey);
      
      console.log("[ProfileService] ✅ ========== SAVE COMPLETE ==========");
    } catch (error: any) {
      console.error("[ProfileService] ❌ ========== CRITICAL ERROR ==========");
      console.error("[ProfileService] ❌ Error caught in catch block");
      console.error("[ProfileService] ❌ Error type:", typeof error);
      console.error("[ProfileService] ❌ Error constructor:", error?.constructor?.name);
      console.error("[ProfileService] ❌ Error message:", error?.message);
      console.error("[ProfileService] ❌ Error stack:", error?.stack);
      console.error("[ProfileService] ❌ Error code:", error?.code);
      console.error("[ProfileService] ❌ Error details:", error?.details);
      console.error("[ProfileService] ❌ Error hint:", error?.hint);
      console.error("[ProfileService] ❌ Full error object:", error);
      console.error("[ProfileService] ❌ Full error JSON:", JSON.stringify(error, Object.getOwnPropertyNames(error), 2));
      console.error("[ProfileService] ❌ Context:", { userId, preferences });
      throw error;
    }
  },

  /**
   * 🔥 CRITICAL: Force invalidate ALL cached profiles
   * Called by webhook after subscription changes to ensure users see updated data
   */
  forceInvalidateCache(): void {
    console.log("[ProfileService] 🔥 Force invalidating ALL profile cache");
    globalCacheVersion++;
    profileCache.clear();
    preferencesCache.clear(); // Also clear preferences cache
    pendingRequests.clear();
  },

  // Clear cache helpers (kept for compatibility)
  clearCachedProfile(userId: string): void {
    console.log("[ProfileService] 🔄 Clearing cache for user:", userId);
    // In the new system, we invalidate the entire cache
    this.forceInvalidateCache();
  },

  clearCache(): void {
    profileCache.clear();
    preferencesCache.clear();
    pendingRequests.clear();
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
