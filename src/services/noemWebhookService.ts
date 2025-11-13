import { supabase } from "@/integrations/supabase/client";
import { Json } from "@/integrations/supabase/database.types";

export interface WebhookDataProperty {
  name: string;
  type: "String" | "Number" | "Boolean" | "Array" | "Object";
  description: string;
  required: boolean;
}

export interface WebhookConfig {
  id?: string;
  name: string;
  description: string;
  endpoint_url: string;
  method: "POST" | "GET" | "PUT" | "DELETE";
  headers: Record<string, string>;
  data_properties: WebhookDataProperty[];
  events: string[]; // Added to filter webhooks by event type
  is_active: boolean;
  hide_function_log: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface WebhookExecutionResult {
  success: boolean;
  status_code?: number;
  response?: unknown;
  error?: string;
  execution_time_ms: number;
}

export interface WebhookLog {
  id: string;
  webhook_id: string | null;
  user_id: string;
  request_payload: Json;
  response_payload: Json;
  status_code: number;
  success: boolean;
  error_message?: string;
  execution_time_ms: number;
  created_at: string;
}

export const noemWebhookService = {
  /**
   * Execute a webhook with the provided data
   */
  async executeWebhook(
    webhookId: string,
    data: Record<string, unknown>,
    userId: string
  ): Promise<WebhookExecutionResult> {
    const startTime = Date.now();

    try {
      // Fetch webhook configuration
      const { data: webhook, error: fetchError } = await supabase
        .from("noem_ai_webhooks")
        .select("*")
        .eq("id", webhookId)
        .eq("is_active", true)
        .single();

      if (fetchError || !webhook) {
        throw new Error("Webhook configuration not found or inactive");
      }

      // Build request payload based on data properties
      const payload = this.buildPayload(webhook.data_properties as unknown as WebhookDataProperty[], data);

      // Execute the HTTP request
      const response = await fetch(webhook.endpoint_url, {
        method: webhook.method as WebhookConfig["method"],
        headers: {
          "Content-Type": "application/json",
          ...this.parseHeaders(webhook.headers as Record<string, string>, data),
        },
        body: webhook.method !== "GET" ? JSON.stringify(payload) : undefined,
      });

      const executionTime = Date.now() - startTime;
      const responseData = await response.json().catch(() => ({}));

      const result: WebhookExecutionResult = {
        success: response.ok,
        status_code: response.status,
        response: responseData,
        execution_time_ms: executionTime,
      };

      // Log the execution
      await this.logExecution(
        webhookId,
        userId,
        payload,
        responseData,
        response.status,
        response.ok,
        undefined,
        executionTime
      );

      return result;
    } catch (error) {
      const executionTime = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : "Unknown error";

      // Log the failure
      await this.logExecution(
        webhookId,
        userId,
        data,
        {},
        0,
        false,
        errorMessage,
        executionTime
      );

      return {
        success: false,
        error: errorMessage,
        execution_time_ms: executionTime,
      };
    }
  },

  /**
   * Build request payload from data properties and provided data
   */
  buildPayload(
    dataProperties: WebhookDataProperty[],
    data: Record<string, unknown>
  ): Record<string, unknown> {
    const payload: Record<string, unknown> = {};

    dataProperties.forEach((prop) => {
      const value = data[prop.name];

      if (prop.required && (value === undefined || value === null)) {
        throw new Error(`Required field "${prop.name}" is missing`);
      }

      if (value !== undefined && value !== null) {
        payload[prop.name] = this.convertValue(value, prop.type);
      }
    });

    return payload;
  },

  /**
   * Convert value to the specified type
   */
  convertValue(value: unknown, type: WebhookDataProperty["type"]): unknown {
    switch (type) {
      case "Number":
        return Number(value);
      case "Boolean":
        return Boolean(value);
      case "Array":
        return Array.isArray(value) ? value : [value];
      case "Object":
        return typeof value === "object" ? value : { value };
      case "String":
      default:
        return String(value);
    }
  },

  /**
   * Parse headers with placeholder replacement
   */
  parseHeaders(
    headers: Record<string, string>,
    data: Record<string, unknown>
  ): Record<string, string> {
    const parsed: Record<string, string> = {};

    Object.entries(headers).forEach(([key, value]) => {
      // Replace {{variable}} placeholders
      let parsedValue = value;
      const matches = value.match(/\{\{([^}]+)\}\}/g);

      if (matches) {
        matches.forEach((match) => {
          const varName = match.replace(/\{\{|\}\}/g, "").trim();
          const replacement = data[varName] || "";
          parsedValue = parsedValue.replace(match, String(replacement));
        });
      }

      parsed[key] = parsedValue;
    });

    return parsed;
  },

  /**
   * Log webhook execution
   */
  async logExecution(
    webhookId: string,
    userId: string,
    requestPayload: Record<string, unknown>,
    responsePayload: Record<string, unknown>,
    statusCode: number,
    success: boolean,
    errorMessage: string | undefined,
    executionTimeMs: number
  ): Promise<void> {
    try {
      const { error } = await supabase.from("noem_ai_webhook_logs").insert({
        webhook_id: webhookId,
        user_id: userId,
        request_payload: requestPayload as unknown as Json,
        response_payload: responsePayload as unknown as Json,
        status_code: statusCode,
        success,
        error_message: errorMessage,
        execution_time_ms: executionTimeMs,
      });
      if (error) {
        console.error("Failed to log webhook execution:", error);
      }
    } catch (error) {
      console.error("Failed to log webhook execution:", error);
    }
  },

  /**
   * Get all webhook configurations
   */
  async getWebhooks(): Promise<WebhookConfig[]> {
    const { data, error } = await supabase
      .from("noem_ai_webhooks")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    return (data as any[]) || [];
  },

  /**
   * Get a single webhook configuration
   */
  async getWebhook(id: string): Promise<WebhookConfig | null> {
    const { data, error } = await supabase
      .from("noem_ai_webhooks")
      .select("*")
      .eq("id", id)
      .single();

    if (error) throw error;
    return data as any;
  },

  /**
   * Create a new webhook configuration
   */
  async createWebhook(webhook: Omit<WebhookConfig, "id" | "created_at" | "updated_at">): Promise<WebhookConfig> {
    const { data, error } = await supabase
      .from("noem_ai_webhooks")
      .insert({
        ...webhook,
        data_properties: webhook.data_properties as unknown as Json,
      })
      .select()
      .single();

    if (error) throw error;
    return data as any;
  },

  /**
   * Update a webhook configuration
   */
  async updateWebhook(id: string, updates: Partial<WebhookConfig>): Promise<WebhookConfig> {
    const { data, error } = await supabase
      .from("noem_ai_webhooks")
      .update({ 
        ...updates, 
        data_properties: updates.data_properties ? (updates.data_properties as unknown as Json) : undefined,
        updated_at: new Date().toISOString() 
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    return data as any;
  },

  /**
   * Delete a webhook configuration
   */
  async deleteWebhook(id: string): Promise<void> {
    const { error } = await supabase
      .from("noem_ai_webhooks")
      .delete()
      .eq("id", id);

    if (error) throw error;
  },

  /**
   * Get active webhooks subscribed to a specific event
   */
  async getWebhooksForEvent(eventType: string): Promise<WebhookConfig[]> {
    const { data, error } = await supabase
      .from("noem_ai_webhooks")
      .select("*")
      .eq("is_active", true)
      .contains("events", [eventType]); // Use contains to find event in array

    if (error) {
      console.error(`Failed to get webhooks for event '${eventType}':`, error);
      return [];
    }

    return (data as any[]) || [];
  },

  /**
   * Get webhook execution logs for a user
   */
  async getUserWebhookLogs(userId: string, limit: number = 50): Promise<WebhookLog[]> {
    const { data, error } = await supabase
      .from("noem_ai_webhook_logs")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) throw error;
    return (data as any[]) || [];
  },

  /**
   * Get webhook execution logs for a specific webhook
   */
  async getWebhookLogs(webhookId: string, limit: number = 50): Promise<WebhookLog[]> {
    const { data, error } = await supabase
      .from("noem_ai_webhook_logs")
      .select("*")
      .eq("webhook_id", webhookId)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) throw error;
    return (data as any[]) || [];
  },
};
