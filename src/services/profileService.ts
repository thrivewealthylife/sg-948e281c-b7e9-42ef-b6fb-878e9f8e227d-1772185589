import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { cache, cacheKeys } from "@/lib/cache";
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

export const profileService = {
  // Get or create a user profile
  async getOrCreateProfile(userId: string): Promise<UserProfile | null> {
    try {
      // Try cache first for better performance
      return await cache.getOrFetch(
        cacheKeys.userProfile(userId),
        async () => {
          console.log("[profileService] Fetching profile for user:", userId);
          
          // First, try to fetch the profile
          const { data: profile, error: fetchError } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", userId)
            .maybeSingle(); // Use maybeSingle to avoid errors when no rows found

          if (fetchError) {
            console.error("[profileService] Error fetching profile:", fetchError);
            throw fetchError;
          }

          // If profile exists, return it
          if (profile) {
            console.log("[profileService] Profile found:", {
              id: profile.id,
              email: profile.email,
              name: profile.full_name,
              plan: profile.plan,
              role: profile.role
            });
            return profile;
          }

          console.log("[profileService] Profile not found, creating new profile...");

          // If profile doesn't exist, fetch the user from auth to get metadata
          const { data: { user }, error: userError } = await supabase.auth.getUser();

          if (userError) {
            console.error("[profileService] Error fetching auth user:", userError);
            throw userError;
          }

          if (!user) {
            console.error("[profileService] No authenticated user found");
            return null;
          }

          if (user.id !== userId) {
            console.error("[profileService] User ID mismatch:", { expected: userId, actual: user.id });
            return null;
          }

          // Create a new profile with proper defaults
          const newProfileData = {
            id: user.id,
            email: user.email,
            full_name: user.user_metadata?.full_name || user.email?.split('@')[0] || "New User",
            plan: "free" as const, // Default plan
            role: "user" as const, // Default role
            avatar_url: user.user_metadata?.avatar_url || null,
            metadata: {}
          };

          console.log("[profileService] Creating new profile:", newProfileData);

          const { data: newProfile, error: createError } = await supabase
            .from("profiles")
            .insert(newProfileData)
            .select()
            .single();

          if (createError) {
            console.error("[profileService] Error creating profile:", createError);
            
            // If profile already exists (race condition), try fetching again
            if (createError.code === "23505") { // Unique violation
              console.log("[profileService] Profile already exists (race condition), fetching again...");
              const { data: existingProfile } = await supabase
                .from("profiles")
                .select("*")
                .eq("id", userId)
                .single();
              
              if (existingProfile) {
                console.log("[profileService] Found existing profile after race condition");
                return existingProfile;
              }
            }
            
            throw createError;
          }

          console.log("[profileService] Profile created successfully:", newProfile);
          return newProfile;
        },
        { ttl: 5 * 60 * 1000 } // 5 minute cache
      );
    } catch (error) {
      console.error("Error in getOrCreateProfile:", error);
      return null;
    }
  },

  // Update user profile information
  async updateProfile(userId: string, updates: Partial<UserProfile>): Promise<UserProfile | null> {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .update(updates)
        .eq("id", userId)
        .select()
        .single();

      if (error) throw error;

      // Invalidate cache after update
      cache.invalidate(cacheKeys.userProfile(userId));
      
      return data as UserProfile;
    } catch (error) {
      console.error("Error updating profile:", error);
      return null;
    }
  },

  // Update user email (requires re-authentication)
  async updateEmail(newEmail: string): Promise<{ error: string | null }> {
    try {
      const { error } = await supabase.auth.updateUser({
        email: newEmail
      });

      if (error) {
        console.error("Error updating email:", error);
        return { error: error.message };
      }

      return { error: null };
    } catch (error) {
      console.error("Unexpected error updating email:", error);
      return { error: "An unexpected error occurred while updating your email" };
    }
  },

  // Send password reset email
  async sendPasswordResetEmail(email: string): Promise<{ error: string | null }> {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/reset-password`,
      });

      if (error) {
        console.error("Error sending password reset email:", error);
        return { error: error.message };
      }

      return { error: null };
    } catch (error) {
      console.error("Unexpected error sending password reset email:", error);
      return { error: "An unexpected error occurred while sending the reset email" };
    }
  },

  // Update user password
  async updatePassword(newPassword: string): Promise<{ error: string | null }> {
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword
      });

      if (error) {
        console.error("Error updating password:", error);
        return { error: error.message };
      }

      return { error: null };
    } catch (error) {
      console.error("Unexpected error updating password:", error);
      return { error: "An unexpected error occurred while updating your password" };
    }
  },

  // Delete user account
  async deleteAccount(userId: string): Promise<{ error: string | null }> {
    try {
      // First, delete the user's profile
      const { error: profileError } = await supabase
        .from("profiles")
        .delete()
        .eq("id", userId);

      if (profileError) {
        console.error("Error deleting profile:", profileError);
        return { error: profileError.message };
      }

      // Note: Supabase doesn't allow client-side user deletion for security reasons
      // The auth.users deletion must be handled via a server-side function or manually by admin
      // We'll sign out the user and return success
      await supabase.auth.signOut();

      return { error: null };
    } catch (error) {
      console.error("Unexpected error deleting account:", error);
      return { error: "An unexpected error occurred while deleting your account" };
    }
  },

  // Upload avatar image
  async uploadAvatar(userId: string, file: File): Promise<{ url: string | null; error: string | null }> {
    try {
      const fileExt = file.name.split(".").pop();
      const fileName = `${userId}-${Date.now()}.${fileExt}`;
      const filePath = `avatars/${fileName}`;

      // Upload file to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: true
        });

      if (uploadError) {
        console.error("Error uploading avatar:", uploadError);
        return { url: null, error: uploadError.message };
      }

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from("avatars")
        .getPublicUrl(filePath);

      // Update profile with avatar URL
      await supabase
        .from("profiles")
        .update({ avatar_url: publicUrl })
        .eq("id", userId);

      return { url: publicUrl, error: null };
    } catch (error) {
      console.error("Unexpected error uploading avatar:", error);
      return { url: null, error: "An unexpected error occurred while uploading your avatar" };
    }
  },

  async getPreferences(userId: string): Promise<Preferences> {
    try {
      // Use maybeSingle() to gracefully handle missing profiles without throwing errors
      const { data, error } = await supabase
        .from("profiles")
        .select("metadata")
        .eq("id", userId)
        .maybeSingle();
      
      // If no profile exists, return empty preferences without logging an error
      if (!data) {
        return {};
      }
      
      if (error) {
        console.error("[profileService] Error fetching preferences:", error);
        return {};
      }
      
      const md = (data as any)?.metadata || {};
      const prefs = (md && typeof md === "object" ? (md as any).preferences : {}) || {};
      return (prefs ?? {}) as Preferences;
    } catch (error) {
      console.error("[profileService] Unexpected error fetching preferences:", error);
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
        console.error("Error loading existing metadata:", fetchError);
        return { error: fetchError.message };
      }

      const md = (data as any)?.metadata || {};
      const currentPrefs: Preferences = (md && typeof md === "object" ? (md as any).preferences : {}) || {};

      const merged: Preferences = {
        ...currentPrefs,
        ...newPrefs,
        pinned_tools: Array.isArray(newPrefs.pinned_tools) ? newPrefs.pinned_tools : currentPrefs.pinned_tools
      };

      const newMetadata = {
        ...(md && typeof md === "object" ? md : {}),
        preferences: merged
      };

      const { error: updateError } = await supabase
        .from("profiles")
        .update({ metadata: newMetadata as Json })
        .eq("id", userId);

      if (updateError) {
        console.error("Error updating preferences:", updateError);
        return { error: updateError.message };
      }
      return { error: null };
    } catch (error) {
      console.error("Unexpected error updating preferences:", error);
      return { error: "Failed to update preferences" };
    }
  }
};
