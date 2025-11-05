
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type CRMSyncLog = Database["public"]["Tables"]["crm_sync_log"]["Row"];
type CRMSyncLogInsert = Database["public"]["Tables"]["crm_sync_log"]["Insert"];

export const crmService = {
  async logSync(syncData: CRMSyncLogInsert) {
    const { data, error } = await supabase
      .from("crm_sync_log")
      .insert(syncData)
      .select()
      .single();

    if (error) throw error;
    return data as CRMSyncLog;
  },

  async updateSyncStatus(syncId: string, status: string, errorMessage?: string) {
    const { data, error } = await supabase
      .from("crm_sync_log")
      .update({
        status,
        error_message: errorMessage,
        synced_at: status === "success" ? new Date().toISOString() : null
      })
      .eq("id", syncId)
      .select()
      .single();

    if (error) throw error;
    return data as CRMSyncLog;
  },

  async syncUserToNinjaPipe(
    userId: string,
    userData: {
      email: string;
      name: string;
      phone?: string;
      goals?: string[];
      focusArea?: string;
      preferences?: Record<string, unknown>;
    }
  ) {
    const syncLog = await this.logSync({
      user_id: userId,
      sync_type: "user_registration",
      sync_data: userData,
      status: "pending"
    });

    try {
      const response = {
        success: true,
        message: "User sync placeholder - NinjaPipe integration pending"
      };

      await this.updateSyncStatus(syncLog.id, "success");
      return response;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      await this.updateSyncStatus(syncLog.id, "failed", errorMessage);
      throw error;
    }
  },

  async syncProgressToNinjaPipe(
    userId: string,
    progressData: {
      milestone: string;
      pillar: string;
      completionDate: string;
    }
  ) {
    const syncLog = await this.logSync({
      user_id: userId,
      sync_type: "progress_update",
      sync_data: progressData,
      status: "pending"
    });

    try {
      const response = {
        success: true,
        message: "Progress sync placeholder - NinjaPipe integration pending"
      };

      await this.updateSyncStatus(syncLog.id, "success");
      return response;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      await this.updateSyncStatus(syncLog.id, "failed", errorMessage);
      throw error;
    }
  },

  async getSyncHistory(userId: string, limit = 20) {
    const { data, error } = await supabase
      .from("crm_sync_log")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) throw error;
    return data;
  }
};
