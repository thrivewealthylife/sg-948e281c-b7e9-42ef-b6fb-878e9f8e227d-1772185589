import { supabase } from "@/integrations/supabase/client";
import { journalEntryService } from "./userContentService";
import { visionBoardService } from "./visionBoardService";

export interface BackupData {
  version: "1.0";
  timestamp: string;
  userId: string;
  data: {
    journals: any[];
    visionBoards: any[];
    habits: any[];
    progress: any[];
    goals: any[];
    profile: any;
  };
}

export interface BackupMetadata {
  id: string;
  timestamp: string;
  size: number;
  itemCount: number;
}

// Google Drive API configuration
const GOOGLE_DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";
const BACKUP_FOLDER_NAME = "Thrive Wealthy Life Backups";

class BackupService {
  private accessToken: string | null = null;

  async exportBackupFile(): Promise<{ blob: Blob | null; fileName: string; size: number; itemCount: number; error: string | null }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return { blob: null, fileName: "", size: 0, itemCount: 0, error: "User not authenticated" };
      }
      const { data: backupData, error } = await this.collectUserData(user.id);
      if (error || !backupData) {
        return { blob: null, fileName: "", size: 0, itemCount: 0, error: error || "Failed to collect backup data" };
      }
      const content = JSON.stringify(backupData, null, 2);
      const blob = new Blob([content], { type: "application/json" });
      const fileName = `TWL_Backup_${new Date().toISOString().split("T")[0]}_${Date.now()}.json`;
      const itemCount =
        backupData.data.journals.length +
        backupData.data.visionBoards.length +
        backupData.data.habits.length +
        backupData.data.progress.length +
        backupData.data.goals.length;
      return { blob, fileName, size: content.length, itemCount, error: null };
    } catch (e: any) {
      return { blob: null, fileName: "", size: 0, itemCount: 0, error: e?.message || "Failed to export backup" };
    }
  }

  async restoreFromFile(file: File): Promise<{ success: boolean; error: string | null }> {
    try {
      const text = await file.text();
      const data = JSON.parse(text) as BackupData;
      return this.restoreFromData(data);
    } catch (e: any) {
      return { success: false, error: e?.message || "Invalid backup file" };
    }
  }

  async restoreFromData(backupData: BackupData): Promise<{ success: boolean; error: string | null }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return { success: false, error: "User not authenticated" };
      }
      if (!backupData?.data || !backupData?.userId) {
        return { success: false, error: "Invalid backup file format" };
      }

      if (Array.isArray(backupData.data.journals)) {
        for (const journal of backupData.data.journals) {
          try {
            await journalEntryService.create({
              content: journal.content,
              date: journal.date,
              mood: journal.mood
            });
          } catch {
            // continue on individual failures
          }
        }
      }

      if (Array.isArray(backupData.data.habits)) {
        try {
          localStorage.setItem("habits", JSON.stringify(backupData.data.habits));
        } catch {
          // ignore localStorage errors
        }
      }

      if (Array.isArray(backupData.data.goals)) {
        for (const goal of backupData.data.goals) {
          try {
            await supabase.from("user_goals").upsert({
              user_id: user.id,
              primary_focus_pillar_id: goal.primary_focus_pillar_id,
              goals: goal.goals,
              engagement_frequency: goal.engagement_frequency,
              coaching_tone: goal.coaching_tone
            });
          } catch {
            // continue
          }
        }
      }

      return { success: true, error: null };
    } catch (e: any) {
      return { success: false, error: e?.message || "Failed to restore data" };
    }
  }

  /**
   * Initialize Google Drive authentication
   */
  async authenticateGoogleDrive(): Promise<{ error: string | null }> {
    try {
      // Request Google OAuth access token
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          scopes: GOOGLE_DRIVE_SCOPE,
          redirectTo: `${window.location.origin}/settings?tab=backup`
        }
      });

      if (error) {
        console.error("[Backup] Google Drive auth error:", error);
        return { error: error.message };
      }

      return { error: null };
    } catch (error: any) {
      console.error("[Backup] Unexpected auth error:", error);
      return { error: "Failed to authenticate with Google Drive" };
    }
  }

  /**
   * Get or create backup folder in Google Drive
   */
  private async getOrCreateBackupFolder(accessToken: string): Promise<{ folderId: string | null; error: string | null }> {
    try {
      // Search for existing backup folder
      const searchResponse = await fetch(
        `https://www.googleapis.com/drive/v3/files?q=name='${BACKUP_FOLDER_NAME}' and mimeType='application/vnd.google-apps.folder' and trashed=false`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`
          }
        }
      );

      const searchData = await searchResponse.json();

      if (searchData.files && searchData.files.length > 0) {
        return { folderId: searchData.files[0].id, error: null };
      }

      // Create new folder if not found
      const createResponse = await fetch(
        'https://www.googleapis.com/drive/v3/files',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            name: BACKUP_FOLDER_NAME,
            mimeType: 'application/vnd.google-apps.folder'
          })
        }
      );

      const createData = await createResponse.json();

      if (createData.id) {
        return { folderId: createData.id, error: null };
      }

      return { folderId: null, error: "Failed to create backup folder" };
    } catch (error: any) {
      console.error("[Backup] Folder creation error:", error);
      return { folderId: null, error: error.message };
    }
  }

  /**
   * Collect all user data for backup
   */
  async collectUserData(userId: string): Promise<{ data: BackupData | null; error: string | null }> {
    try {
      console.log("[Backup] Collecting user data...");

      // Get user profile
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .single();

      if (profileError) {
        console.error("[Backup] Profile fetch error:", profileError);
      }

      // Get journal entries
      const journals = await journalEntryService.getAll({ limit: 1000 }).catch(() => []);

      // Get vision boards with sections and images
      const { data: visionBoards } = await supabase
        .from("vision_boards")
        .select(`
          *,
          vision_board_sections (
            *,
            vision_board_images (*)
          )
        `)
        .eq("user_id", userId);

      // Get user goals
      const { data: goals } = await supabase
        .from("user_goals")
        .select("*")
        .eq("user_id", userId);

      // Get progress data
      const { data: progress } = await supabase
        .from("user_progress")
        .select("*")
        .eq("user_id", userId);

      // Get habits from localStorage (not in database yet)
      const habits = JSON.parse(localStorage.getItem("habits") || "[]");

      const backupData: BackupData = {
        version: "1.0",
        timestamp: new Date().toISOString(),
        userId,
        data: {
          journals: journals || [],
          visionBoards: visionBoards || [],
          habits: habits || [],
          progress: progress || [],
          goals: goals || [],
          profile: profile || {}
        }
      };

      console.log("[Backup] Data collected successfully");
      return { data: backupData, error: null };
    } catch (error: any) {
      console.error("[Backup] Data collection error:", error);
      return { data: null, error: "Failed to collect user data" };
    }
  }

  /**
   * Create backup to Google Drive
   */
  async createBackup(accessToken: string): Promise<{ metadata: BackupMetadata | null; error: string | null }> {
    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return { metadata: null, error: "User not authenticated" };
      }

      // Get or create backup folder
      const { folderId, error: folderError } = await this.getOrCreateBackupFolder(accessToken);
      if (folderError || !folderId) {
        return { metadata: null, error: folderError || "Failed to access backup folder" };
      }

      // Collect user data
      const { data: backupData, error: dataError } = await this.collectUserData(user.id);
      if (dataError || !backupData) {
        return { metadata: null, error: dataError || "Failed to collect backup data" };
      }

      // Create backup file
      const fileName = `TWL_Backup_${new Date().toISOString().split('T')[0]}_${Date.now()}.json`;
      const backupContent = JSON.stringify(backupData, null, 2);
      const blob = new Blob([backupContent], { type: 'application/json' });

      // Upload to Google Drive
      const metadata = {
        name: fileName,
        mimeType: 'application/json',
        parents: [folderId]
      };

      const form = new FormData();
      form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
      form.append('file', blob);

      const uploadResponse = await fetch(
        'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`
          },
          body: form
        }
      );

      const uploadData = await uploadResponse.json();

      if (uploadData.id) {
        const itemCount = 
          backupData.data.journals.length +
          backupData.data.visionBoards.length +
          backupData.data.habits.length +
          backupData.data.progress.length +
          backupData.data.goals.length;

        return {
          metadata: {
            id: uploadData.id,
            timestamp: backupData.timestamp,
            size: backupContent.length,
            itemCount
          },
          error: null
        };
      }

      return { metadata: null, error: "Failed to upload backup to Google Drive" };
    } catch (error: any) {
      console.error("[Backup] Backup creation error:", error);
      return { metadata: null, error: error.message || "Failed to create backup" };
    }
  }

  /**
   * List available backups from Google Drive
   */
  async listBackups(accessToken: string): Promise<{ backups: BackupMetadata[]; error: string | null }> {
    try {
      // Get backup folder
      const { folderId, error: folderError } = await this.getOrCreateBackupFolder(accessToken);
      if (folderError || !folderId) {
        return { backups: [], error: folderError || "Failed to access backup folder" };
      }

      // List backup files
      const response = await fetch(
        `https://www.googleapis.com/drive/v3/files?q='${folderId}' in parents and trashed=false&orderBy=createdTime desc`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`
          }
        }
      );

      const data = await response.json();

      if (data.files) {
        const backups: BackupMetadata[] = data.files.map((file: any) => ({
          id: file.id,
          timestamp: file.createdTime,
          size: parseInt(file.size || "0"),
          itemCount: 0 // Will be populated when backup is downloaded
        }));

        return { backups, error: null };
      }

      return { backups: [], error: null };
    } catch (error: any) {
      console.error("[Backup] List backups error:", error);
      return { backups: [], error: error.message };
    }
  }

  /**
   * Restore backup from Google Drive
   */
  async restoreBackup(
    accessToken: string,
    backupId: string
  ): Promise<{ success: boolean; error: string | null }> {
    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return { success: false, error: "User not authenticated" };
      }

      // Download backup file
      const response = await fetch(
        `https://www.googleapis.com/drive/v3/files/${backupId}?alt=media`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`
          }
        }
      );

      const backupData: BackupData = await response.json();

      // Validate backup data
      if (!backupData.data || !backupData.userId) {
        return { success: false, error: "Invalid backup file format" };
      }

      console.log("[Backup] Restoring data...");

      // Restore journal entries
      if (backupData.data.journals && backupData.data.journals.length > 0) {
        for (const journal of backupData.data.journals) {
          await journalEntryService.create({
            content: journal.content,
            date: journal.date,
            mood: journal.mood
          });
        }
      }

      // Restore habits to localStorage
      if (backupData.data.habits && backupData.data.habits.length > 0) {
        localStorage.setItem("habits", JSON.stringify(backupData.data.habits));
      }

      // Restore user goals
      if (backupData.data.goals && backupData.data.goals.length > 0) {
        for (const goal of backupData.data.goals) {
          await supabase.from("user_goals").upsert({
            user_id: user.id,
            primary_focus_pillar_id: goal.primary_focus_pillar_id,
            goals: goal.goals,
            engagement_frequency: goal.engagement_frequency,
            coaching_tone: goal.coaching_tone
          });
        }
      }

      console.log("[Backup] Data restored successfully");
      return { success: true, error: null };
    } catch (error: any) {
      console.error("[Backup] Restore error:", error);
      return { success: false, error: error.message || "Failed to restore backup" };
    }
  }

  /**
   * Delete backup from Google Drive
   */
  async deleteBackup(accessToken: string, backupId: string): Promise<{ error: string | null }> {
    try {
      const response = await fetch(
        `https://www.googleapis.com/drive/v3/files/${backupId}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${accessToken}`
          }
        }
      );

      if (response.ok) {
        return { error: null };
      }

      return { error: "Failed to delete backup" };
    } catch (error: any) {
      console.error("[Backup] Delete error:", error);
      return { error: error.message };
    }
  }
}

export const backupService = new BackupService();
