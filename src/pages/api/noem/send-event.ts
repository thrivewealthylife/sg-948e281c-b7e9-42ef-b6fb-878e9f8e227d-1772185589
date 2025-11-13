import type { NextApiRequest, NextApiResponse } from "next";
import { noemWebhookService } from "@/services/noemWebhookService";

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
  // Only allow POST requests
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const event = req.body as AppEvent;

    // Validate required fields
    if (!event.event_type || !event.user_id) {
      return res.status(400).json({
        error: "Invalid event format",
        message: "event_type and user_id are required"
      });
    }

    // Get active webhooks configured for this event type
    const webhooks = await noemWebhookService.getWebhooksForEvent(event.event_type);

    if (!webhooks || webhooks.length === 0) {
      // No webhooks configured for this event - that's okay, just return success
      return res.status(200).json({
        success: true,
        message: `No webhooks configured for event type '${event.event_type}'`,
        webhooks_notified: 0
      });
    }

    // Send event to all subscribed webhooks
    const results = await Promise.allSettled(
      webhooks.map(webhook => 
        noemWebhookService.executeWebhook(webhook.id!, { // webhook.id is guaranteed to exist here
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
