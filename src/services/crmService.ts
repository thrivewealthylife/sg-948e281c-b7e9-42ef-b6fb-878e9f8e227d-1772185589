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
    // Acquire bearer token for authenticated API call
    const { data: { session } } = await supabase.auth.getSession();
    const token = session?.access_token;
    if (!token) {
      return { success: false, error: "No session token available" };
    }

    const res = await fetch("/api/crm/ninjapipe/sync-user", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify({
        userId,
        ...userData
      }),
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { success: false, error: json?.error || "Sync failed" };
    }
    return json;
  },

  async syncProgressToNinjaPipe(
    userId: string,
    progressData: {
      milestone: string;
      pillar: string;
      completionDate: string;
    }
  ) {
    const { data: { session } } = await supabase.auth.getSession();
    const token = session?.access_token;
    if (!token) {
      return { success: false, error: "No session token available" };
    }

    const res = await fetch("/api/crm/ninjapipe/progress", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify({
        userId,
        ...progressData
      }),
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { success: false, error: json?.error || "Progress sync failed" };
    }
    return json;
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
