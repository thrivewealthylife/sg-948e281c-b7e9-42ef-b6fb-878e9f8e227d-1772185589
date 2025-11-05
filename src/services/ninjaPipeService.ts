import { supabase } from "@/integrations/supabase/client";

export interface NinjaPipeLead {
  email: string;
  name: string;
  phone?: string;
  tags?: string[];
  customFields?: Record<string, unknown>;
}

export interface NinjaPipeConfig {
  apiKey: string;
  baseUrl?: string;
  pipelineId?: string;
}

export interface ProgressUpdate {
  userId: string;
  milestoneType: "onboarding_complete" | "first_session" | "week_complete" | "streak_milestone" | "pillar_complete";
  milestoneData?: Record<string, unknown>;
}

export const ninjaPipeService = {
  config: {
    baseUrl: process.env.NEXT_PUBLIC_NINJAPIPE_BASE_URL || "https://api.ninjapipe.com/v1",
    apiKey: process.env.NEXT_PUBLIC_NINJAPIPE_API_KEY || "",
    pipelineId: process.env.NEXT_PUBLIC_NINJAPIPE_PIPELINE_ID || "",
  },

  async createLead(lead: NinjaPipeLead): Promise<{ success: boolean; leadId?: string; error?: string }> {
    try {
      if (!this.config.apiKey) {
        console.warn("NinjaPipe API key not configured. Skipping lead creation.");
        return { success: false, error: "API key not configured" };
      }

      const response = await fetch(`${this.config.baseUrl}/leads`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${this.config.apiKey}`,
        },
        body: JSON.stringify({
          email: lead.email,
          name: lead.name,
          phone: lead.phone,
          tags: lead.tags || [],
          custom_fields: lead.customFields || {},
          pipeline_id: this.config.pipelineId,
          source: "Thrive Wealthy Life App"
        }),
      });

      if (!response.ok) {
        throw new Error(`NinjaPipe API error: ${response.status}`);
      }

      const data = await response.json();

      await this.logCrmSync("lead_created", lead.email, data);

      return {
        success: true,
        leadId: data.id || data.lead_id
      };
    } catch (error) {
      console.error("Error creating NinjaPipe lead:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error"
      };
    }
  },

  async updateLead(
    leadId: string,
    updates: Partial<NinjaPipeLead>
  ): Promise<{ success: boolean; error?: string }> {
    try {
      if (!this.config.apiKey) {
        console.warn("NinjaPipe API key not configured. Skipping lead update.");
        return { success: false, error: "API key not configured" };
      }

      const response = await fetch(`${this.config.baseUrl}/leads/${leadId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${this.config.apiKey}`,
        },
        body: JSON.stringify(updates),
      });

      if (!response.ok) {
        throw new Error(`NinjaPipe API error: ${response.status}`);
      }

      const data = await response.json();

      await this.logCrmSync("lead_updated", leadId, data);

      return { success: true };
    } catch (error) {
      console.error("Error updating NinjaPipe lead:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error"
      };
    }
  },

  async addTagToLead(leadId: string, tag: string): Promise<{ success: boolean; error?: string }> {
    try {
      if (!this.config.apiKey) {
        return { success: false, error: "API key not configured" };
      }

      const response = await fetch(`${this.config.baseUrl}/leads/${leadId}/tags`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${this.config.apiKey}`,
        },
        body: JSON.stringify({ tag }),
      });

      if (!response.ok) {
        throw new Error(`NinjaPipe API error: ${response.status}`);
      }

      return { success: true };
    } catch (error) {
      console.error("Error adding tag to lead:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error"
      };
    }
  },

  async syncUserRegistration(
    userId: string,
    email: string,
    name: string,
    metadata?: Record<string, unknown>
  ): Promise<void> {
    const lead: NinjaPipeLead = {
      email,
      name,
      tags: ["new_user", "app_registration"],
      customFields: {
        user_id: userId,
        registration_date: new Date().toISOString(),
        source: "web_app",
        ...metadata
      }
    };

    const result = await this.createLead(lead);

    if (result.success && result.leadId) {
      await supabase.from("profiles").update({
        crm_lead_id: result.leadId
      }).eq("id", userId);
    }
  },

  async syncProgressMilestone(update: ProgressUpdate): Promise<void> {
    try {
      const { data: profile } = await supabase
        .from("profiles")
        .select("email, full_name, crm_lead_id")
        .eq("id", update.userId)
        .single();

      if (!profile || !profile.crm_lead_id) {
        console.warn("No CRM lead ID found for user. Skipping milestone sync.");
        return;
      }

      const tags = this.getMilestoneTag(update.milestoneType);
      
      for (const tag of tags) {
        await this.addTagToLead(profile.crm_lead_id, tag);
      }

      await this.updateLead(profile.crm_lead_id, {
        customFields: {
          last_milestone: update.milestoneType,
          milestone_date: new Date().toISOString(),
          milestone_data: update.milestoneData
        }
      });

      await this.logCrmSync(update.userId, "milestone_synced", profile.email || "", {
        milestone: update.milestoneType,
        data: update.milestoneData
      });
    } catch (error) {
      console.error("Error syncing progress milestone:", error);
    }
  },

  getMilestoneTag(milestoneType: ProgressUpdate["milestoneType"]): string[] {
    const tagMap: Record<ProgressUpdate["milestoneType"], string[]> = {
      onboarding_complete: ["onboarding_complete", "engaged"],
      first_session: ["first_session", "active_user"],
      week_complete: ["week_1_complete", "committed"],
      streak_milestone: ["streak_achieved", "highly_engaged"],
      pillar_complete: ["pillar_complete", "advanced_user"]
    };

    return tagMap[milestoneType] || ["milestone_achieved"];
  },

  async logCrmSync(
    userId: string,
    syncType: string,
    identifier: string,
    data: Record<string, unknown>
  ): Promise<void> {
    try {
      await supabase.from("crm_sync_log").insert({
        user_id: userId,
        sync_type: syncType,
        identifier: identifier,
        sync_data: data as any,
        synced_at: new Date().toISOString(),
      });
    } catch (error) {
      console.error("Error logging CRM sync:", error);
    }
  },

  async triggerFollowUp(userId: string, followUpType: "inactive" | "milestone" | "encouragement"): Promise<void> {
    try {
      const { data: profile } = await supabase
        .from("profiles")
        .select("email, full_name, crm_lead_id")
        .eq("id", userId)
        .single();

      if (!profile || !profile.crm_lead_id) return;

      const followUpTags: Record<typeof followUpType, string> = {
        inactive: "needs_follow_up_inactive",
        milestone: "send_congratulations",
        encouragement: "send_encouragement"
      };

      await this.addTagToLead(profile.crm_lead_id, followUpTags[followUpType]);
    } catch (error) {
      console.error("Error triggering follow-up:", error);
    }
  }
};
