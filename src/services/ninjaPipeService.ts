export interface NinjaPipeLead {
  email: string;
  name: string;
  phone?: string;
  tags?: string[];
  customFields?: Record<string, unknown>;
  pipelineId?: string;
}

type CreateLeadResponse = {
  id?: string;
  lead_id?: string;
  [key: string]: unknown;
};

type NinjaPipeResult<T = unknown> = {
  ok: boolean;
  status: number;
  data?: T;
  error?: string;
  leadId?: string;
};

const config = {
  baseUrl: process.env.NINJAPIPE_BASE_URL || "https://www.ninjapipe.app/api",
  apiKey: process.env.NINJAPIPE_API_KEY || "",
  pipelineId: process.env.NINJAPIPE_PIPELINE_ID || "",
};

function isConfigured(): boolean {
  return Boolean(config.apiKey);
}

async function http<T = unknown>(path: string, init: RequestInit): Promise<NinjaPipeResult<T>> {
  try {
    if (!isConfigured()) {
      return { ok: false, status: 503, error: "NinjaPipe not configured" };
    }

    const res = await fetch(`${config.baseUrl}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${config.apiKey}`,
        ...(init.headers || {}),
      },
    });

    const status = res.status;
    let data: any = undefined;
    try {
      data = await res.json();
    } catch {
      /* ignore non-JSON */
    }

    if (!res.ok) {
      return {
        ok: false,
        status,
        error: (data && (data.error || data.message)) || `NinjaPipe error ${status}`,
        data,
      };
    }

    return { ok: true, status, data };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Unknown error";
    return { ok: false, status: 500, error: msg };
  }
}

export const ninjaPipeService = {
  isConfigured,

  async createLead(lead: NinjaPipeLead): Promise<NinjaPipeResult<CreateLeadResponse>> {
    const payload = {
      email: lead.email,
      name: lead.name,
      phone: lead.phone,
      tags: Array.isArray(lead.tags) ? lead.tags : [],
      custom_fields: lead.customFields || {},
      pipeline_id: lead.pipelineId || config.pipelineId || undefined,
      source: "Thrive Wealthy Life App",
    };

    // Use /contacts endpoint as specified
    const res = await http<CreateLeadResponse>("/contacts", {
      method: "POST",
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      const id = (res.data as any)?.id || (res.data as any)?.contact_id || (res.data as any)?.lead_id;
      return { ...res, leadId: id };
    }
    return res;
  },

  async updateLead(
    leadId: string,
    updates: Partial<NinjaPipeLead>
  ): Promise<NinjaPipeResult> {
    const payload: Record<string, unknown> = {
      email: updates.email,
      name: updates.name,
      phone: updates.phone,
      tags: updates.tags,
      custom_fields: updates.customFields,
      pipeline_id: updates.pipelineId || undefined,
    };

    Object.keys(payload).forEach((k) => {
      if (payload[k as keyof typeof payload] === undefined) {
        delete payload[k as keyof typeof payload];
      }
    });

    // Use /contacts endpoint for updates too
    return http(`/contacts/${leadId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  async addTagToLead(leadId: string, tag: string): Promise<NinjaPipeResult> {
    return http(`/contacts/${leadId}/tags`, {
      method: "POST",
      body: JSON.stringify({ tag }),
    });
  },

  async trackEvent(eventName: string, payload: Record<string, unknown>): Promise<void> {
    if (!isConfigured()) {
      console.warn("[NinjaPipe] Skipping event tracking, not configured.");
      return;
    }

    try {
      // This is a fire-and-forget call from the client-side.
      // The API route will handle the secure call to the actual CRM.
      fetch("/api/crm/ninjapipe/track-event", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          eventName,
          payload,
          userId: payload.userId, // Pass through from callsite
          email: payload.email,   // Pass through from callsite
        }),
      }).catch(err => {
        // Log errors but don't block the user's flow
        console.error("[NinjaPipe] Failed to fire trackEvent:", err);
      });
    } catch (e) {
      // Catch synchronous errors if any
      console.error("[NinjaPipe] Synchronous error in trackEvent:", e);
    }
  },
};