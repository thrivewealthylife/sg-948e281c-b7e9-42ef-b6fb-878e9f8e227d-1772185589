import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import type { Json } from "@/integrations/supabase/database.types";

type UserProfile = Tables<"profiles">;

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
      // First, try to fetch the profile
      const { data: profile, error: fetchError } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .single();

      if (fetchError && fetchError.code !== "PGRST116") { // PGRST116 means no rows found
        console.error("Error fetching profile:", fetchError);
        throw fetchError;
      }

      // If profile exists, return it
      if (profile) {
        return profile;
      }

      // If profile doesn't exist, fetch the user from auth to get metadata
      const { data: { user } } = await supabase.auth.getUser(userId);

      if (!user) {
        console.error("User not found in auth, cannot create profile");
        return null;
      }

      // Create a new profile
      const newProfileData = {
        id: user.id,
        email: user.email,
        full_name: user.user_metadata?.full_name || user.email?.split('@')[0] || "New User",
        plan: "free", // Default plan
        role: "user" // Default role
      };

      const { data: newProfile, error: createError } = await supabase
        .from("profiles")
        .insert(newProfileData)
        .select()
        .single();

      if (createError) {
        console.error("Error creating profile:", createError);
        throw createError;
      }

      return newProfile;
    } catch (error) {
      console.error("Unexpected error in getOrCreateProfile:", error);
      return null;
    }
  },

  // Update user profile information
  async updateProfile(userId: string, updates: Partial<UserProfile>): Promise<{ data: UserProfile | null; error: string | null }> {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .update(updates)
        .eq("id", userId)
        .select()
        .single();

      if (error) {
        console.error("Error updating profile:", error);
        return { data: null, error: error.message };
      }

      return { data, error: null };
    } catch (error) {
      console.error("Unexpected error updating profile:", error);
      return { data: null, error: "An unexpected error occurred while updating your profile" };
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
      // First check if profile exists by querying just the ID (lightweight check)
      const { data: profileCheck, error: checkError } = await supabase
        .from("profiles")
        .select("id")
        .eq("id", userId)
        .maybeSingle();
      
      // If profile doesn't exist, return empty preferences immediately
      if (checkError || !profileCheck) {
        console.log("[profileService] Profile not found, returning empty preferences");
        return {};
      }
      
      // Profile exists, now fetch the metadata
      const { data, error } = await supabase
        .from("profiles")
        .select("metadata")
        .eq("id", userId)
        .single();
      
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
