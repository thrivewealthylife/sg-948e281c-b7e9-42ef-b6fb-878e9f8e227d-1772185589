
import { supabase } from "@/integrations/supabase/client";

interface TarventContact {
  email: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  customFields?: Record<string, any>;
  tags?: string[];
  lists?: string[];
}

interface TarventResponse {
  success: boolean;
  data?: any;
  error?: string;
}

/**
 * Tarvent Email Marketing Service
 * Handles all interactions with Tarvent API for email automation
 */
export const tarventService = {
  /**
   * Get Tarvent API credentials from environment
   */
  getCredentials() {
    const apiKey = process.env.NEXT_PUBLIC_TARVENT_API_KEY;
    const apiUrl = process.env.NEXT_PUBLIC_TARVENT_API_URL || "https://api.tarvent.com/v1";
    
    if (!apiKey) {
      throw new Error("Tarvent API key not configured");
    }
    
    return { apiKey, apiUrl };
  },

  /**
   * Make authenticated request to Tarvent API
   */
  async makeRequest(
    endpoint: string,
    method: "GET" | "POST" | "PUT" | "DELETE" = "GET",
    body?: any
  ): Promise<TarventResponse> {
    try {
      const { apiKey, apiUrl } = this.getCredentials();
      
      const response = await fetch(`${apiUrl}${endpoint}`, {
        method,
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`,
        },
        body: body ? JSON.stringify(body) : undefined,
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.message || `Tarvent API error: ${response.status}`,
        };
      }

      return {
        success: true,
        data,
      };
    } catch (error) {
      console.error("[Tarvent] API request failed:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  },

  /**
   * Add or update a contact in Tarvent
   */
  async upsertContact(contact: TarventContact): Promise<TarventResponse> {
    return this.makeRequest("/contacts", "POST", {
      email: contact.email,
      first_name: contact.firstName,
      last_name: contact.lastName,
      phone: contact.phone,
      custom_fields: contact.customFields,
      tags: contact.tags,
      lists: contact.lists,
    });
  },

  /**
   * Sync user to Tarvent on registration
   */
  async syncUserOnRegistration(
    userId: string,
    email: string,
    fullName?: string,
    phone?: string
  ): Promise<void> {
    try {
      const [firstName, ...lastNameParts] = (fullName || "").split(" ");
      const lastName = lastNameParts.join(" ");

      const result = await this.upsertContact({
        email,
        firstName: firstName || undefined,
        lastName: lastName || undefined,
        phone,
        tags: ["new_user", "twl_member"],
        lists: ["main_list"],
        customFields: {
          user_id: userId,
          registration_date: new Date().toISOString(),
          source: "thrive_wealthy_life",
        },
      });

      if (!result.success) {
        console.error("[Tarvent] Failed to sync user on registration:", result.error);
      } else {
        console.log("[Tarvent] User synced successfully:", email);
      }
    } catch (error) {
      console.error("[Tarvent] Error syncing user on registration:", error);
    }
  },

  /**
   * Update contact tags based on user activity
   */
  async updateContactTags(email: string, tags: string[]): Promise<TarventResponse> {
    return this.makeRequest("/contacts/tags", "POST", {
      email,
      tags,
    });
  },

  /**
   * Tag user based on plan upgrade
   */
  async tagUserOnUpgrade(email: string, plan: "premium" | "lifetime"): Promise<void> {
    try {
      const tags = plan === "lifetime" ? ["lifetime_member", "premium_member"] : ["premium_member"];
      
      const result = await this.updateContactTags(email, tags);

      if (!result.success) {
        console.error("[Tarvent] Failed to tag user on upgrade:", result.error);
      }
    } catch (error) {
      console.error("[Tarvent] Error tagging user on upgrade:", error);
    }
  },

  /**
   * Track user activity for segmentation
   */
  async trackActivity(
    email: string,
    activityType: string,
    activityData?: Record<string, any>
  ): Promise<TarventResponse> {
    return this.makeRequest("/events", "POST", {
      email,
      event_type: activityType,
      event_data: activityData,
      timestamp: new Date().toISOString(),
    });
  },

  /**
   * Trigger automated workflow
   */
  async triggerWorkflow(
    email: string,
    workflowId: string,
    data?: Record<string, any>
  ): Promise<TarventResponse> {
    return this.makeRequest("/workflows/trigger", "POST", {
      email,
      workflow_id: workflowId,
      data,
    });
  },

  /**
   * Send welcome email workflow on registration
   */
  async sendWelcomeEmail(email: string, firstName?: string): Promise<void> {
    try {
      const result = await this.triggerWorkflow(email, "welcome_series", {
        first_name: firstName,
        app_url: process.env.NEXT_PUBLIC_APP_URL || "https://app.thrivewealthylife.com",
      });

      if (!result.success) {
        console.error("[Tarvent] Failed to trigger welcome email:", result.error);
      }
    } catch (error) {
      console.error("[Tarvent] Error triggering welcome email:", error);
    }
  },

  /**
   * Track pillar completion for segmentation
   */
  async trackPillarCompletion(
    userId: string,
    pillarName: string,
    progressPercentage: number
  ): Promise<void> {
    try {
      const { data: profile } = await supabase
        .from("profiles")
        .select("email")
        .eq("id", userId)
        .single();

      if (!profile?.email) return;

      await this.trackActivity(profile.email, "pillar_progress", {
        pillar_name: pillarName,
        progress_percentage: progressPercentage,
        timestamp: new Date().toISOString(),
      });

      if (progressPercentage === 100) {
        await this.updateContactTags(profile.email, [`completed_${pillarName.toLowerCase().replace(/\s+/g, "_")}`]);
      }
    } catch (error) {
      console.error("[Tarvent] Error tracking pillar completion:", error);
    }
  },

  /**
   * Sync user's current state to Tarvent
   */
  async syncUserState(userId: string): Promise<void> {
    try {
      const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .single();

      if (!profile?.email) return;

      const customFields: Record<string, any> = {
        plan: profile.plan,
        last_active: new Date().toISOString(),
      };

      const tags: string[] = ["twl_member"];
      
      if (profile.plan === "premium") tags.push("premium_member");
      if (profile.plan === "lifetime") tags.push("lifetime_member");

      await this.upsertContact({
        email: profile.email,
        firstName: profile.full_name?.split(" ")[0],
        lastName: profile.full_name?.split(" ").slice(1).join(" "),
        phone: profile.phone_number || undefined,
        customFields,
        tags,
      });
    } catch (error) {
      console.error("[Tarvent] Error syncing user state:", error);
    }
  },

  /**
   * Remove user from all lists (on account deletion)
   */
  async unsubscribeUser(email: string): Promise<TarventResponse> {
    return this.makeRequest("/contacts/unsubscribe", "POST", {
      email,
      unsubscribe_from_all: true,
    });
  },
};
