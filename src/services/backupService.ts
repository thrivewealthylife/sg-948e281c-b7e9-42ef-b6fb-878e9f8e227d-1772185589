
import { supabase } from "@/integrations/supabase/client";
import { journalEntryService } from "./userContentService";
import { visionBoardService } from "./visionBoardService";
import { encryptJSON, decryptJSON } from "@/lib/crypto";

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
  provider?: "google" | "supabase" | "supabase_table" | "dropbox" | "onedrive";
  path?: string;
  name?: string;
  encrypted?: boolean;
}

const GOOGLE_DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";
const BACKUP_FOLDER_NAME = "Thrive Wealthy Life Backups";

// Supabase storage bucket for backups
const SUPABASE_BACKUP_BUCKET = "user-backups";

type RestoreInput = BackupData | { encrypted: true; [k: string]: any };

class BackupService {
  async exportBackupFile(passphrase?: string): Promise<{ blob: Blob | null; fileName: string; size: number; itemCount: number; error: string | null }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return { blob: null, fileName: "", size: 0, itemCount: 0, error: "User not authenticated" };
      }
      const { data: backupData, error } = await this.collectUserData(user.id);
      if (error || !backupData) {
        return { blob: null, fileName: "", size: 0, itemCount: 0, error: error || "Failed to collect backup data" };
      }

      let fileNameBase = `TWL_Backup_${new Date().toISOString().split("T")[0]}_${Date.now()}.json`;
      let content: string;
      let encrypted = false;

      if (passphrase && passphrase.trim().length > 0) {
        const envelope = await encryptJSON(backupData, passphrase);
        content = JSON.stringify({
          version: backupData.version,
          timestamp: backupData.timestamp,
          userId: backupData.userId,
          encrypted: true,
          alg: envelope.alg,
          iv: envelope.iv,
          salt: envelope.salt,
          ciphertext: envelope.ciphertext
        });
        fileNameBase += ".enc";
        encrypted = true;
      } else {
        content = JSON.stringify(backupData, null, 2);
      }

      const blob = new Blob([content], { type: "application/json" });

      const itemCount =
        (backupData.data.journals?.length || 0) +
        (backupData.data.visionBoards?.length || 0) +
        (backupData.data.habits?.length || 0) +
        (backupData.data.progress?.length || 0) +
        (backupData.data.goals?.length || 0);

      return { blob, fileName: fileNameBase, size: content.length, itemCount, error: null };
    } catch (e: any) {
      return { blob: null, fileName: "", size: 0, itemCount: 0, error: e?.message || "Failed to export backup" };
    }
  }

  async restoreFromFile(file: File, passphrase?: string): Promise<{ success: boolean; error: string | null }> {
    try {
      const text = await file.text();
      const data = JSON.parse(text) as RestoreInput;
      return this.restoreFromData(data, passphrase);
    } catch (e: any) {
      return { success: false, error: e?.message || "Invalid backup file" };
    }
  }

  async restoreFromData(input: RestoreInput, passphrase?: string): Promise<{ success: boolean; error: string | null }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return { success: false, error: "User not authenticated" };
      }

      let backupData: BackupData | null = null;

      if ((input as any)?.encrypted) {
        if (!passphrase || passphrase.trim().length === 0) {
          return { success: false, error: "This backup is encrypted. Please provide the passphrase." };
        }
        try {
          const plain = await decryptJSON(input as any, passphrase);
          backupData = plain as BackupData;
        } catch (err: any) {
          return { success: false, error: "Failed to decrypt. Passphrase may be incorrect." };
        }
      } else {
        backupData = input as BackupData;
      }

      if (!backupData?.data || !backupData?.userId) {
        return { success: false, error: "Invalid backup file format" };
      }

      // Journals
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

      // Habits (local only)
      if (Array.isArray(backupData.data.habits)) {
        try {
          localStorage.setItem("habits", JSON.stringify(backupData.data.habits));
        } catch {
          // ignore localStorage errors
        }
      }

      // Goals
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

      // Vision boards: non-destructive upserts
      if (Array.isArray(backupData.data.visionBoards)) {
        for (const vb of backupData.data.visionBoards) {
          try {
            await supabase
              .from("vision_boards")
              .upsert({ id: vb.id, user_id: user.id, title: vb.title, description: vb.description })
              .select()
              .single();
            // Sections and images handled best with dedicated service; skip deep sync to keep non-destructive behavior
          } catch {
            // continue
          }
        }
      }

      // Profile: merge selected fields if present
      if (backupData.data.profile) {
        try {
          const update: Record<string, any> = {};
          ["full_name", "plan", "timezone"].forEach((k) => {
            if (backupData!.data.profile[k] !== undefined) update[k] = backupData!.data.profile[k];
          });
          if (Object.keys(update).length > 0) {
            await supabase.from("profiles").update(update).eq("id", user.id);
          }
        } catch {
          // ignore
        }
      }

      return { success: true, error: null };
    } catch (e: any) {
      return { success: false, error: e?.message || "Failed to restore data" };
    }
  }

  async authenticateGoogleDrive(): Promise<{ error: string | null }> {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          scopes: GOOGLE_DRIVE_SCOPE,
          redirectTo: `${window.location.origin}/settings?tab=backup`
        }
      });
      if (error) return { error: error.message };
      return { error: null };
    } catch (error: any) {
      return { error: "Failed to authenticate with Google Drive" };
    }
  }

  private async getOrCreateDriveFolder(accessToken: string): Promise<{ folderId: string | null; error: string | null }> {
    try {
      const searchResponse = await fetch(
        `https://www.googleapis.com/drive/v3/files?q=name='${BACKUP_FOLDER_NAME}' and mimeType='application/vnd.google-apps.folder' and trashed=false`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      const searchData = await searchResponse.json();
      if (searchData.files && searchData.files.length > 0) {
        return { folderId: searchData.files[0].id, error: null };
      }
      const createResponse = await fetch("https://www.googleapis.com/drive/v3/files", {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({ name: BACKUP_FOLDER_NAME, mimeType: "application/vnd.google-apps.folder" })
      });
      const createData = await createResponse.json();
      if (createData.id) return { folderId: createData.id, error: null };
      return { folderId: null, error: "Failed to create backup folder" };
    } catch (error: any) {
      return { folderId: null, error: error.message };
    }
  }

  async collectUserData(userId: string): Promise<{ data: BackupData | null; error: string | null }> {
    try {
      const { data: profile } = await supabase.from("profiles").select("*").eq("id", userId).single();
      const journals = await journalEntryService.getAll({ limit: 1000 }).catch(() => []);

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

      const { data: goals } = await supabase.from("user_goals").select("*").eq("user_id", userId);
      const { data: progress } = await supabase.from("user_progress").select("*").eq("user_id", userId);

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

      const ok = backupData;
      return { data: ok, error: null };
    } catch (error: any) {
      return { data: null, error: "Failed to collect user data" };
    }
  }

  // Google Drive: create/list/restore/delete (with optional encryption)
  async createBackupGoogle(accessToken: string, passphrase?: string): Promise<{ metadata: BackupMetadata | null; error: string | null }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return { metadata: null, error: "User not authenticated" };

      const { folderId, error: folderError } = await this.getOrCreateDriveFolder(accessToken);
      if (folderError || !folderId) return { metadata: null, error: folderError || "Failed to access backup folder" };

      const { data: backupData, error: dataError } = await this.collectUserData(user.id);
      if (dataError || !backupData) return { metadata: null, error: dataError || "Failed to collect backup data" };

      let bodyBlob: Blob;
      let fileName = `TWL_Backup_${new Date().toISOString().split("T")[0]}_${Date.now()}.json`;
      let encrypted = false;

      if (passphrase && passphrase.trim().length > 0) {
        const envelope = await encryptJSON(backupData, passphrase);
        const payload = {
          version: backupData.version,
          timestamp: backupData.timestamp,
          userId: backupData.userId,
          encrypted: true,
          alg: envelope.alg,
          iv: envelope.iv,
          salt: envelope.salt,
          ciphertext: envelope.ciphertext
        };
        bodyBlob = new Blob([JSON.stringify(payload)], { type: "application/json" });
        fileName += ".enc";
        encrypted = true;
      } else {
        bodyBlob = new Blob([JSON.stringify(backupData, null, 2)], { type: "application/json" });
      }

      const metadata = { name: fileName, mimeType: "application/json", parents: [folderId] };
      const form = new FormData();
      form.append("metadata", new Blob([JSON.stringify(metadata)], { type: "application/json" }));
      form.append("file", bodyBlob);

      const uploadResponse = await fetch(
        "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart",
        { method: "POST", headers: { Authorization: `Bearer ${accessToken}` }, body: form }
      );
      const uploadData = await uploadResponse.json();

      if (uploadData.id) {
        const itemCount =
          (backupData.data.journals?.length || 0) +
          (backupData.data.visionBoards?.length || 0) +
          (backupData.data.habits?.length || 0) +
          (backupData.data.progress?.length || 0) +
          (backupData.data.goals?.length || 0);

        return {
          metadata: {
            id: uploadData.id,
            timestamp: backupData.timestamp,
            size: Number(bodyBlob.size || 0),
            itemCount,
            provider: "google",
            name: fileName,
            encrypted
          },
          error: null
        };
      }
      return { metadata: null, error: "Failed to upload backup to Google Drive" };
    } catch (error: any) {
      return { metadata: null, error: error?.message || "Failed to create backup" };
    }
  }

  async listBackupsGoogle(accessToken: string): Promise<{ backups: BackupMetadata[]; error: string | null }> {
    try {
      const { folderId, error: folderError } = await this.getOrCreateDriveFolder(accessToken);
      if (folderError || !folderId) return { backups: [], error: folderError || "Failed to access backup folder" };

      const response = await fetch(
        `https://www.googleapis.com/drive/v3/files?q='${folderId}' in parents and trashed=false&orderBy=createdTime desc&fields=files(id,name,createdTime,size)`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      const data = await response.json();
      if (!data.files) return { backups: [], error: null };

      const backups: BackupMetadata[] = data.files.map((f: any) => ({
        id: f.id,
        timestamp: f.createdTime,
        size: parseInt(f.size || "0"),
        itemCount: 0,
        provider: "google",
        name: f.name,
        encrypted: typeof f.name === "string" ? f.name.endsWith(".enc") : false
      }));
      return { backups, error: null };
    } catch (error: any) {
      return { backups: [], error: error?.message || "Failed to list backups" };
    }
  }

  async restoreBackupGoogle(accessToken: string, backupId: string, passphrase?: string): Promise<{ success: boolean; error: string | null }> {
    try {
      const response = await fetch(`https://www.googleapis.com/drive/v3/files/${backupId}?alt=media`, {
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      const payload = await response.json();
      return this.restoreFromData(payload as RestoreInput, passphrase);
    } catch (error: any) {
      return { success: false, error: error?.message || "Failed to restore backup" };
    }
  }

  async deleteBackupGoogle(accessToken: string, backupId: string): Promise<{ error: string | null }> {
    try {
      const resp = await fetch(`https://www.googleapis.com/drive/v3/files/${backupId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      if (resp.ok) return { error: null };
      return { error: "Failed to delete backup" };
    } catch (error: any) {
      return { error: error?.message || "Failed to delete backup" };
    }
  }

  // Supabase Storage (primary) with DB fallback
  private async getCurrentUserId(): Promise<string | null> {
    const { data: { user } } = await supabase.auth.getUser();
    return user?.id || null;
    }

  async createBackupSupabase(passphrase?: string): Promise<{ metadata: BackupMetadata | null; error: string | null }> {
    try {
      const userId = await this.getCurrentUserId();
      if (!userId) return { metadata: null, error: "User not authenticated" };
      const { data: backupData, error: dataError } = await this.collectUserData(userId);
      if (dataError || !backupData) return { metadata: null, error: dataError || "Failed to collect backup data" };

      let body: Blob;
      let fileName = `TWL_Backup_${new Date().toISOString().split("T")[0]}_${Date.now()}.json`;
      let encrypted = false;

      if (passphrase && passphrase.trim().length > 0) {
        const envelope = await encryptJSON(backupData, passphrase);
        const payload = {
          version: backupData.version,
          timestamp: backupData.timestamp,
          userId: backupData.userId,
          encrypted: true,
          alg: envelope.alg,
          iv: envelope.iv,
          salt: envelope.salt,
          ciphertext: envelope.ciphertext
        };
        fileName += ".enc";
        body = new Blob([JSON.stringify(payload)], { type: "application/json" });
        encrypted = true;
      } else {
        body = new Blob([JSON.stringify(backupData, null, 2)], { type: "application/json" });
      }

      const path = `${userId}/${fileName}`;
      const { data, error } = await supabase.storage.from(SUPABASE_BACKUP_BUCKET).upload(path, body, {
        contentType: "application/json",
        upsert: false
      });

      if (!error && data) {
        const itemCount =
          (backupData.data.journals?.length || 0) +
          (backupData.data.visionBoards?.length || 0) +
          (backupData.data.habits?.length || 0) +
          (backupData.data.progress?.length || 0) +
          (backupData.data.goals?.length || 0);

        // Track metadata in table for quick lists
        await supabase.from("user_backups").insert({
          user_id: userId,
          provider: "supabase",
          storage_path: data.path,
          size: body.size,
          encrypted
        });

        return {
          metadata: { id: data.path, timestamp: backupData.timestamp, size: Number(body.size), itemCount, provider: "supabase", path: data.path, name: fileName, encrypted },
          error: null
        };
      }

      // Fallback to DB table storage
      const text = await body.text();
      const { data: row, error: dbError } = await supabase
        .from("user_backups")
        .insert({
          user_id: userId,
          provider: "supabase_table",
          storage_path: null,
          size: text.length,
          encrypted,
          data: JSON.parse(text)
        })
        .select("*")
        .single();

      if (dbError) return { metadata: null, error: "Failed to store backup" };

      return {
        metadata: {
          id: row.id,
          timestamp: backupData.timestamp,
          size: text.length,
          itemCount:
            (backupData.data.journals?.length || 0) +
            (backupData.data.visionBoards?.length || 0) +
            (backupData.data.habits?.length || 0) +
            (backupData.data.progress?.length || 0) +
            (backupData.data.goals?.length || 0),
          provider: "supabase_table",
          name: fileName,
          encrypted
        },
        error: null
      };
    } catch (error: any) {
      return { metadata: null, error: error?.message || "Failed to create backup" };
    }
  }

  async listBackupsSupabase(): Promise<{ backups: BackupMetadata[]; error: string | null }> {
    try {
      const userId = await this.getCurrentUserId();
      if (!userId) return { backups: [], error: "User not authenticated" };

      // Try storage listing first
      const { data: objects, error } = await supabase.storage.from(SUPABASE_BACKUP_BUCKET).list(userId, {
        limit: 100,
        offset: 0,
        sortBy: { column: "created_at", order: "desc" }
      });

      const storageBackups: BackupMetadata[] = Array.isArray(objects)
        ? objects.map((o: any) => ({
            id: `${userId}/${o.name}`,
            path: `${userId}/${o.name}`,
            name: o.name,
            timestamp: o.created_at || new Date().toISOString(),
            size: Number(o.metadata?.size || o.size || 0),
            itemCount: 0,
            provider: "supabase",
            encrypted: typeof o.name === "string" ? o.name.endsWith(".enc") : false
          }))
        : [];

      // Merge with table metadata (including fallback rows)
      const { data: rows } = await supabase
        .from("user_backups")
        .select("id, created_at, provider, storage_path, size, encrypted")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      const tableBackups: BackupMetadata[] =
        rows?.map((r: any) => ({
          id: r.provider === "supabase" ? r.storage_path : r.id,
          timestamp: r.created_at,
          size: Number(r.size || 0),
          itemCount: 0,
          provider: r.provider,
          path: r.storage_path || r.id,
          encrypted: !!r.encrypted
        })) || [];

      // Deduplicate by id, prefer storage meta
      const map = new Map<string, BackupMetadata>();
      [...tableBackups, ...storageBackups].forEach((b) => {
        map.set(b.id, b);
      });

      return { backups: Array.from(map.values()).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()), error: null };
    } catch (error: any) {
      return { backups: [], error: error?.message || "Failed to list backups" };
    }
  }

  async restoreBackupSupabase(idOrPath: string, passphrase?: string): Promise<{ success: boolean; error: string | null }> {
    try {
      const userId = await this.getCurrentUserId();
      if (!userId) return { success: false, error: "User not authenticated" };

      if (idOrPath.includes("/")) {
        // Storage object path
        const { data, error } = await supabase.storage.from(SUPABASE_BACKUP_BUCKET).download(idOrPath);
        if (error || !data) return { success: false, error: "Failed to download backup" };
        const text = await data.text();
        const json = JSON.parse(text) as RestoreInput;
        return this.restoreFromData(json, passphrase);
      }

      // Fallback row in table
      const { data: row, error } = await supabase.from("user_backups").select("data, encrypted").eq("id", idOrPath).single();
      if (error || !row) return { success: false, error: "Backup not found" };
      return this.restoreFromData(row.data as RestoreInput, passphrase);
    } catch (error: any) {
      return { success: false, error: error?.message || "Failed to restore backup" };
    }
  }

  async deleteBackupSupabase(idOrPath: string): Promise<{ error: string | null }> {
    try {
      if (idOrPath.includes("/")) {
        const { error } = await supabase.storage.from(SUPABASE_BACKUP_BUCKET).remove([idOrPath]);
        if (!error) {
          await supabase.from("user_backups").delete().eq("storage_path", idOrPath);
          return { error: null };
        }
        return { error: error?.message || "Failed to delete storage backup" };
      }
      const { error } = await supabase.from("user_backups").delete().eq("id", idOrPath);
      if (!error) return { error: null };
      return { error: error?.message || "Failed to delete backup" };
    } catch (error: any) {
      return { error: error?.message || "Failed to delete backup" };
    }
  }

  // Dropbox (BYO token)
  private dropboxApiHeaders(token: string, extra?: Record<string, string>) {
    return { Authorization: `Bearer ${token}`, "Content-Type": "application/octet-stream", ...extra };
  }

  async createBackupDropbox(token: string, passphrase?: string): Promise<{ metadata: BackupMetadata | null; error: string | null }> {
    try {
      const userId = await this.getCurrentUserId();
      if (!userId) return { metadata: null, error: "User not authenticated" };
      const { data: backupData, error: dataError } = await this.collectUserData(userId);
      if (dataError || !backupData) return { metadata: null, error: dataError || "Failed to collect backup data" };

      let fileName = `TWL_Backup_${new Date().toISOString().split("T")[0]}_${Date.now()}.json`;
      let payload: string;
      let encrypted = false;
      if (passphrase && passphrase.trim().length > 0) {
        const envelope = await encryptJSON(backupData, passphrase);
        payload = JSON.stringify({
          version: backupData.version,
          timestamp: backupData.timestamp,
          userId: backupData.userId,
          encrypted: true,
          alg: envelope.alg,
          iv: envelope.iv,
          salt: envelope.salt,
          ciphertext: envelope.ciphertext
        });
        fileName += ".enc";
        encrypted = true;
      } else {
        payload = JSON.stringify(backupData, null, 2);
      }

      const path = `/Apps/${BACKUP_FOLDER_NAME}/${fileName}`;
      const resp = await fetch("https://content.dropboxapi.com/2/files/upload", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Dropbox-API-Arg": JSON.stringify({ path, mode: "add", autorename: true, mute: false }),
          "Content-Type": "application/octet-stream"
        },
        body: new TextEncoder().encode(payload)
      });

      if (!resp.ok) {
        const te = await resp.text();
        return { metadata: null, error: te || "Dropbox upload failed" };
      }
      const meta = await resp.json();
      return {
        metadata: {
          id: meta.id,
          timestamp: backupData.timestamp,
          size: Number(meta.size || payload.length),
          itemCount:
            (backupData.data.journals?.length || 0) +
            (backupData.data.visionBoards?.length || 0) +
            (backupData.data.habits?.length || 0) +
            (backupData.data.progress?.length || 0) +
            (backupData.data.goals?.length || 0),
          provider: "dropbox",
          name: fileName,
          path,
          encrypted
        },
        error: null
      };
    } catch (error: any) {
      return { metadata: null, error: error?.message || "Failed to create Dropbox backup" };
    }
  }

  async listBackupsDropbox(token: string): Promise<{ backups: BackupMetadata[]; error: string | null }> {
    try {
      const resp = await fetch("https://api.dropboxapi.com/2/files/list_folder", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ path: `/Apps/${BACKUP_FOLDER_NAME}`, recursive: false })
      });
      if (!resp.ok) return { backups: [], error: "Failed to list Dropbox folder" };
      const data = await resp.json();
      const entries = Array.isArray(data.entries) ? data.entries : [];
      const backups: BackupMetadata[] = entries
        .filter((e: any) => e[".tag"] === "file")
        .map((f: any) => ({
          id: f.id,
          timestamp: f.client_modified || f.server_modified || new Date().toISOString(),
          size: Number(f.size || 0),
          itemCount: 0,
          provider: "dropbox",
          name: f.name,
          path: f.path_display,
          encrypted: typeof f.name === "string" ? f.name.endsWith(".enc") : false
        }));
      return { backups, error: null };
    } catch (error: any) {
      return { backups: [], error: error?.message || "Failed to list Dropbox backups" };
    }
  }

  async restoreBackupDropbox(token: string, path: string, passphrase?: string): Promise<{ success: boolean; error: string | null }> {
    try {
      const resp = await fetch("https://content.dropboxapi.com/2/files/download", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Dropbox-API-Arg": JSON.stringify({ path }) }
      });
      if (!resp.ok) return { success: false, error: "Failed to download from Dropbox" };
      const text = await resp.text();
      const json = JSON.parse(text) as RestoreInput;
      return this.restoreFromData(json, passphrase);
    } catch (error: any) {
      return { success: false, error: error?.message || "Failed to restore from Dropbox" };
    }
  }

  async deleteBackupDropbox(token: string, path: string): Promise<{ error: string | null }> {
    try {
      const resp = await fetch("https://api.dropboxapi.com/2/files/delete_v2", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ path })
      });
      if (resp.ok) return { error: null };
      return { error: "Failed to delete Dropbox file" };
    } catch (error: any) {
      return { error: error?.message || "Failed to delete Dropbox backup" };
    }
  }

  // OneDrive (BYO token)
  async createBackupOneDrive(token: string, passphrase?: string): Promise<{ metadata: BackupMetadata | null; error: string | null }> {
    try {
      const userId = await this.getCurrentUserId();
      if (!userId) return { metadata: null, error: "User not authenticated" };
      const { data: backupData, error: dataError } = await this.collectUserData(userId);
      if (dataError || !backupData) return { metadata: null, error: dataError || "Failed to collect backup data" };

      let fileName = `TWL_Backup_${new Date().toISOString().split("T")[0]}_${Date.now()}.json`;
      let payload: string;
      let encrypted = false;
      if (passphrase && passphrase.trim().length > 0) {
        const envelope = await encryptJSON(backupData, passphrase);
        payload = JSON.stringify({
          version: backupData.version,
          timestamp: backupData.timestamp,
          userId: backupData.userId,
          encrypted: true,
          alg: envelope.alg,
          iv: envelope.iv,
          salt: envelope.salt,
          ciphertext: envelope.ciphertext
        });
        fileName += ".enc";
        encrypted = true;
      } else {
        payload = JSON.stringify(backupData, null, 2);
      }

      const uploadUrl = `https://graph.microsoft.com/v1.0/me/drive/special/approot:/${encodeURIComponent(BACKUP_FOLDER_NAME)}/${encodeURIComponent(fileName)}:/content`;
      const resp = await fetch(uploadUrl, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: payload
      });
      if (!resp.ok) {
        const te = await resp.text();
        return { metadata: null, error: te || "OneDrive upload failed" };
      }
      const meta = await resp.json();
      return {
        metadata: {
          id: meta.id,
          timestamp: backupData.timestamp,
          size: Number(meta.size || payload.length),
          itemCount:
            (backupData.data.journals?.length || 0) +
            (backupData.data.visionBoards?.length || 0) +
            (backupData.data.habits?.length || 0) +
            (backupData.data.progress?.length || 0) +
            (backupData.data.goals?.length || 0),
          provider: "onedrive",
          name: meta.name || fileName,
          path: meta.parentReference?.path ? `${meta.parentReference.path}/${meta.name}` : meta.name,
          encrypted
        },
        error: null
      };
    } catch (error: any) {
      return { metadata: null, error: error?.message || "Failed to create OneDrive backup" };
    }
  }

  async listBackupsOneDrive(token: string): Promise<{ backups: BackupMetadata[]; error: string | null }> {
    try {
      const listUrl = `https://graph.microsoft.com/v1.0/me/drive/special/approot:/${encodeURIComponent(BACKUP_FOLDER_NAME)}:/children`;
      const resp = await fetch(listUrl, { headers: { Authorization: `Bearer ${token}` } });
      if (!resp.ok) return { backups: [], error: "Failed to list OneDrive backups" };
      const data = await resp.json();
      const value = Array.isArray(data.value) ? data.value : [];
      const backups: BackupMetadata[] = value.map((f: any) => ({
        id: f.id,
        timestamp: f.fileSystemInfo?.createdDateTime || new Date().toISOString(),
        size: Number(f.size || 0),
        itemCount: 0,
        provider: "onedrive",
        name: f.name,
        path: f.parentReference?.path ? `${f.parentReference.path}/${f.name}` : f.name,
        encrypted: typeof f.name === "string" ? f.name.endsWith(".enc") : false
      }));
      return { backups, error: null };
    } catch (error: any) {
      return { backups: [], error: error?.message || "Failed to list OneDrive backups" };
    }
  }

  async restoreBackupOneDrive(token: string, itemId: string, passphrase?: string): Promise<{ success: boolean; error: string | null }> {
    try {
      const url = `https://graph.microsoft.com/v1.0/me/drive/items/${encodeURIComponent(itemId)}/content`;
      const resp = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      if (!resp.ok) return { success: false, error: "Failed to download OneDrive backup" };
      const text = await resp.text();
      const json = JSON.parse(text) as RestoreInput;
      return this.restoreFromData(json, passphrase);
    } catch (error: any) {
      return { success: false, error: error?.message || "Failed to restore OneDrive backup" };
    }
  }

  async deleteBackupOneDrive(token: string, itemId: string): Promise<{ error: string | null }> {
    try {
      const url = `https://graph.microsoft.com/v1.0/me/drive/items/${encodeURIComponent(itemId)}`;
      const resp = await fetch(url, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } });
      if (resp.ok) return { error: null };
      return { error: "Failed to delete OneDrive backup" };
    } catch (error: any) {
      return { error: error?.message || "Failed to delete OneDrive backup" };
    }
  }
}

export const backupService = new BackupService();
  