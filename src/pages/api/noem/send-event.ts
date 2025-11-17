import type { NextApiRequest, NextApiResponse } from "next";
import { noemWebhookService } from "@/services/noemWebhookService";

function verifyBearer(req: NextApiRequest): { ok: boolean; message?: string } {
  const required = process.env.TWL_API_TOKEN;
  if (!required) {
    console.warn("[Noem API] TWL_API_TOKEN not set – allowing request without auth");
    return { ok: true };
  }
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith("Bearer ")) {
    return { ok: false, message: "Missing or invalid Authorization header" };
  }
  const token = auth.slice("Bearer ".length).trim();
  if (token !== required) {
    return { ok: false, message: "Invalid bearer token" };
  }
  return { ok: true };
}

/**
 * API Endpoint: Send Event to Noem Agent
 * 
 * Purpose: TWL app uses this to notify Noem agent about important events
 * 
 * This is how TWL app (MASTER) communicates state changes to Noem agent
 * 
 * Supported events:
 * - meditation_completed: User finished a meditation
 * - session_started: User started a daily session
 * - goal_achieved: User reached a goal
 * - streak_milestone: User reached streak milestone
 * - pillar_progress: Progress update on a pillar
 */

interface AppEvent {
  event_type: string;
  user_id: string;
  data: any;
  metadata?: any;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const auth = verifyBearer(req);
  if (!auth.ok) {
    return res.status(401).json({ error: "Unauthorized", message: auth.message });
  }

  try {
    const event = req.body as AppEvent;

    if (!event.event_type || !event.user_id) {
      return res.status(400).json({
        error: "Invalid event format",
        message: "event_type and user_id are required"
      });
    }

    const webhooks = await noemWebhookService.getWebhooksForEvent(event.event_type);

    if (!webhooks || webhooks.length === 0) {
      return res.status(200).json({
        success: true,
        message: `No webhooks configured for event type '${event.event_type}'`,
        webhooks_notified: 0
      });
    }

    const results = await Promise.allSettled(
      webhooks.map(webhook => 
        noemWebhookService.executeWebhook(webhook.id!, {
          event_type: event.event_type,
          user_id: event.user_id,
          ...event.data,
        }, event.user_id)
      )
    );

    const successful = results.filter(r => r.status === "fulfilled" && (r.value as any).success).length;
    const failed = results.filter(r => r.status === "rejected").length;

    return res.status(200).json({
      success: true,
      webhooks_notified: successful,
      webhooks_failed: failed,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error("[Noem API] Error sending event:", error);
    return res.status(500).json({
      error: "Internal server error",
      message: error instanceof Error ? error.message : "Unknown error"
    });
  }
}
