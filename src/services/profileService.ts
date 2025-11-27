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

export const profileService = {
  // CRITICAL: Simple, fast profile fetch - no caching, no complexity
  async getOrCreateProfile(userId: string): Promise<UserProfile | null> {
    try {
      console.log("[profileService] Fetching profile for:", userId);
      
      // Simple query - just get the profile
      const { data: profile, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .single();

      if (error) {
        // If profile doesn't exist, create it
        if (error.code === "PGRST116") {
          console.log("[profileService] Profile not found, creating...");
          return await this.createProfile(userId);
        }
        
        console.error("[profileService] Error fetching profile:", error);
        return null;
      }

      console.log("[profileService] Profile loaded:", {
        email: profile.email,
        name: profile.full_name,
        role: profile.role,
        plan: profile.plan
      });

      return profile;
    } catch (error) {
      console.error("[profileService] Unexpected error:", error);
      return null;
    }
  },

  // Create new profile for first-time users
  async createProfile(userId: string): Promise<UserProfile | null> {
    try {
      // Get user data from auth
      const { data: { user }, error: userError } = await supabase.auth.getUser();

      if (userError || !user || user.id !== userId) {
        console.error("[profileService] Cannot create profile - auth issue");
        return null;
      }

      // Create profile with defaults
      const newProfile = {
        id: user.id,
        email: user.email,
        full_name: user.user_metadata?.full_name || user.email?.split('@')[0] || "User",
        plan: "free" as const,
        role: "user" as const,
        avatar_url: user.user_metadata?.avatar_url || null,
        metadata: {}
      };

      const { data, error } = await supabase
        .from("profiles")
        .insert(newProfile)
        .select()
        .single();

      if (error) {
        // Race condition - profile was created by another request
        if (error.code === "23505") {
          const { data: existing } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", userId)
            .single();
          return existing || null;
        }
        
        console.error("[profileService] Error creating profile:", error);
        return null;
      }

      console.log("[profileService] Profile created successfully");
      return data;
    } catch (error) {
      console.error("[profileService] Unexpected error creating profile:", error);
      return null;
    }
  },

  // Update profile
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

  // Update email
  async updateEmail(newEmail: string): Promise<{ error: string | null }> {
    try {
      const { error } = await supabase.auth.updateUser({ email: newEmail });
      return { error: error ? error.message : null };
    } catch (error) {
      console.error("[profileService] Error updating email:", error);
      return { error: "Failed to update email" };
    }
  },

  // Send password reset email
  async sendPasswordResetEmail(email: string): Promise<{ error: string | null }> {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/callback`,
      });
      return { error: error ? error.message : null };
    } catch (error) {
      console.error("[profileService] Error sending reset email:", error);
      return { error: "Failed to send reset email" };
    }
  },

  // Update password
  async updatePassword(newPassword: string): Promise<{ error: string | null }> {
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      return { error: error ? error.message : null };
    } catch (error) {
      console.error("[profileService] Error updating password:", error);
      return { error: "Failed to update password" };
    }
  },

  // Delete account
  async deleteAccount(userId: string): Promise<{ error: string | null }> {
    try {
      const { error } = await supabase.from("profiles").delete().eq("id", userId);
      
      if (error) {
        console.error("[profileService] Error deleting profile:", error);
        return { error: error.message };
      }

      await supabase.auth.signOut();
      return { error: null };
    } catch (error) {
      console.error("[profileService] Error deleting account:", error);
      return { error: "Failed to delete account" };
    }
  },

  // Upload avatar
  async uploadAvatar(userId: string, file: File): Promise<{ url: string | null; error: string | null }> {
    try {
      const fileExt = file.name.split(".").pop();
      const fileName = `${userId}-${Date.now()}.${fileExt}`;
      const filePath = `avatars/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(filePath, file, { cacheControl: "3600", upsert: true });

      if (uploadError) {
        console.error("[profileService] Error uploading avatar:", uploadError);
        return { url: null, error: uploadError.message };
      }

      const { data: { publicUrl } } = supabase.storage
        .from("avatars")
        .getPublicUrl(filePath);

      await supabase.from("profiles").update({ avatar_url: publicUrl }).eq("id", userId);

      return { url: publicUrl, error: null };
    } catch (error) {
      console.error("[profileService] Error uploading avatar:", error);
      return { url: null, error: "Failed to upload avatar" };
    }
  },

  // Get user preferences
  async getPreferences(userId: string): Promise<Preferences> {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("metadata")
        .eq("id", userId)
        .maybeSingle();
      
      if (!data || error) return {};
      
      const md = (data as any)?.metadata || {};
      const prefs = (md && typeof md === "object" ? (md as any).preferences : {}) || {};
      return (prefs ?? {}) as Preferences;
    } catch (error) {
      console.error("[profileService] Error fetching preferences:", error);
      return {};
    }
  },

  // Update user preferences
  async updatePreferences(userId: string, newPrefs: Preferences): Promise<{ error: string | null }> {
    try {
      const { data, error: fetchError } = await supabase
        .from("profiles")
        .select("metadata")
        .eq("id", userId)
        .single();

      if (fetchError) {
        console.error("[profileService] Error loading metadata:", fetchError);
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
        console.error("[profileService] Error updating preferences:", updateError);
        return { error: updateError.message };
      }
      
      return { error: null };
    } catch (error) {
      console.error("[profileService] Error updating preferences:", error);
      return { error: "Failed to update preferences" };
    }
  }
};