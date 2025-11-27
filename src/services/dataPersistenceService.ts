import { supabase } from "@/integrations/supabase/client";
import { Json } from "@/integrations/supabase/types";

export interface BackupData {
  profile: any;
  habits: any[];
  gratitude_entries: any[];
  journal_entries: any[];
  vision_boards: any[];
  affirmation_favorites: any[];
  meditation_favorites: any[];
  user_progress: any[];
  daily_sessions: any[];
  ai_coaching_history: any[];
  created_at: string;
}

export const dataPersistenceService = {
  /**
   * Create a complete backup of user data
   */
  async createBackup(userId: string): Promise<{
    data: BackupData | null;
    error: Error | null;
  }> {
    try {
      console.log("[Persistence] Creating backup for user:", userId);

      // Fetch all user data in parallel
      const [
        profileResult,
        habitsResult,
        gratitudeResult,
        journalResult,
        visionBoardsResult,
        affirmationFavsResult,
        meditationFavsResult,
        progressResult,
        sessionsResult,
        coachingResult,
      ] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", userId).single(),
        supabase.from("habits").select("*").eq("user_id", userId),
        supabase.from("gratitude_entries").select("*").eq("user_id", userId),
        supabase.from("journal_entries").select("*").eq("user_id", userId),
        supabase.from("vision_boards").select("*, vision_board_sections(*, vision_board_images(*))").eq("user_id", userId),
        supabase.from("affirmation_favorites").select("*").eq("user_id", userId),
        supabase.from("meditation_favorites").select("*").eq("user_id", userId),
        supabase.from("user_progress").select("*").eq("user_id", userId),
        supabase.from("daily_sessions").select("*").eq("user_id", userId),
        supabase.from("ai_coaching_history").select("*").eq("user_id", userId),
      ]);

      const backupData: BackupData = {
        profile: profileResult.data,
        habits: habitsResult.data || [],
        gratitude_entries: gratitudeResult.data || [],
        journal_entries: journalResult.data || [],
        vision_boards: visionBoardsResult.data || [],
        affirmation_favorites: affirmationFavsResult.data || [],
        meditation_favorites: meditationFavsResult.data || [],
        user_progress: progressResult.data || [],
        daily_sessions: sessionsResult.data || [],
        ai_coaching_history: coachingResult.data || [],
        created_at: new Date().toISOString(),
      };

      // Store backup in database
      const { error: backupError } = await supabase
        .from("user_backups")
        .insert({
          user_id: userId,
          data: backupData as unknown as Json,
          size: JSON.stringify(backupData).length,
          provider: "supabase",
        });

      if (backupError) {
        console.error("[Persistence] Backup storage error:", backupError);
        return { data: null, error: backupError };
      }

      console.log("[Persistence] Backup created successfully");
      return { data: backupData, error: null };
    } catch (e: any) {
      console.error("[Persistence] Unexpected backup error:", e);
      return { data: null, error: e };
    }
  },

  /**
   * List all backups for a user
   */
  async listBackups(userId: string): Promise<{
    data: any[] | null;
    error: Error | null;
  }> {
    try {
      const { data, error } = await supabase
        .from("user_backups")
        .select("id, created_at, size, provider")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("[Persistence] List backups error:", error);
        return { data: null, error };
      }

      return { data, error: null };
    } catch (e: any) {
      console.error("[Persistence] Unexpected list error:", e);
      return { data: null, error: e };
    }
  },

  /**
   * Get a specific backup
   */
  async getBackup(backupId: string): Promise<{
    data: BackupData | null;
    error: Error | null;
  }> {
    try {
      const { data, error } = await supabase
        .from("user_backups")
        .select("data")
        .eq("id", backupId)
        .single();

      if (error) {
        console.error("[Persistence] Get backup error:", error);
        return { data: null, error };
      }

      return { data: data.data as unknown as BackupData, error: null };
    } catch (e: any) {
      console.error("[Persistence] Unexpected get backup error:", e);
      return { data: null, error: e };
    }
  },

  /**
   * Restore data from backup
   */
  async restoreBackup(
    userId: string,
    backupId: string
  ): Promise<{ error: Error | null }> {
    try {
      console.log("[Persistence] Restoring backup:", backupId);

      // Get backup data
      const { data: backupData, error: getError } = await this.getBackup(backupId);

      if (getError || !backupData) {
        return { error: getError || new Error("Backup not found") };
      }

      // Restore habits
      if (backupData.habits.length > 0) {
        await supabase.from("habits").upsert(backupData.habits);
      }

      // Restore gratitude entries
      if (backupData.gratitude_entries.length > 0) {
        await supabase.from("gratitude_entries").upsert(backupData.gratitude_entries);
      }

      // Restore journal entries
      if (backupData.journal_entries.length > 0) {
        await supabase.from("journal_entries").upsert(backupData.journal_entries);
      }

      // Restore progress
      if (backupData.user_progress.length > 0) {
        await supabase.from("user_progress").upsert(backupData.user_progress);
      }

      console.log("[Persistence] Backup restored successfully");
      return { error: null };
    } catch (e: any) {
      console.error("[Persistence] Unexpected restore error:", e);
      return { error: e };
    }
  },

  /**
   * Delete a backup
   */
  async deleteBackup(backupId: string): Promise<{ error: Error | null }> {
    try {
      const { error } = await supabase
        .from("user_backups")
        .delete()
        .eq("id", backupId);

      if (error) {
        console.error("[Persistence] Delete backup error:", error);
        return { error };
      }

      return { error: null };
    } catch (e: any) {
      console.error("[Persistence] Unexpected delete error:", e);
      return { error: e };
    }
  },

  /**
   * Export user data as JSON
   */
  async exportData(userId: string): Promise<{
    data: Blob | null;
    error: Error | null;
  }> {
    try {
      const { data: backupData, error } = await this.createBackup(userId);

      if (error || !backupData) {
        return { data: null, error: error || new Error("Failed to create backup") };
      }

      const blob = new Blob([JSON.stringify(backupData, null, 2)], {
        type: "application/json",
      });

      return { data: blob, error: null };
    } catch (e: any) {
      console.error("[Persistence] Unexpected export error:", e);
      return { data: null, error: e };
    }
  },

  /**
   * Auto-save functionality for forms
   */
  autoSave: {
    timers: new Map<string, NodeJS.Timeout>(),

    /**
     * Schedule an auto-save operation
     */
    schedule(
      key: string,
      callback: () => Promise<void>,
      delay: number = 2000
    ) {
      // Clear existing timer
      if (this.timers.has(key)) {
        clearTimeout(this.timers.get(key)!);
      }

      // Schedule new save
      const timer = setTimeout(async () => {
        try {
          await callback();
          this.timers.delete(key);
        } catch (error) {
          console.error("[AutoSave] Error:", error);
        }
      }, delay);

      this.timers.set(key, timer);
    },

    /**
     * Cancel a scheduled auto-save
     */
    cancel(key: string) {
      if (this.timers.has(key)) {
        clearTimeout(this.timers.get(key)!);
        this.timers.delete(key);
      }
    },

    /**
     * Cancel all auto-saves
     */
    cancelAll() {
      this.timers.forEach((timer) => clearTimeout(timer));
      this.timers.clear();
    },
  },
};
