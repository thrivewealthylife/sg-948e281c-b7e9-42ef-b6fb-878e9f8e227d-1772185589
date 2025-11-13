import { NextApiRequest, NextApiResponse } from "next";
import { programService } from "@/services/programService";

/**
 * Webhook endpoint for Noem agent to report module completion
 * 
 * Expected payload:
 * {
 *   user_id: string;
 *   content_id: string;
 *   completion_source: "guided" | "recorded" | "manual";
 *   session_data?: Record<string, unknown>;
 *   timestamp: string;
 * }
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  // Only allow POST
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    // Verify webhook secret
    const webhookSecret = req.headers["x-webhook-secret"];
    const expectedSecret = process.env.NOEM_WEBHOOK_SECRET;

    if (!expectedSecret || webhookSecret !== expectedSecret) {
      console.error("Invalid webhook secret");
      return res.status(401).json({ error: "Unauthorized" });
    }

    // Parse payload
    const {
      user_id,
      content_id,
      completion_source = "guided",
      session_data,
      timestamp
    } = req.body;

    // Validate required fields
    if (!user_id || !content_id) {
      return res.status(400).json({
        error: "Missing required fields: user_id, content_id"
      });
    }

    // Validate completion_source
    const validSources = ["guided", "recorded", "manual"];
    if (!validSources.includes(completion_source)) {
      return res.status(400).json({
        error: "Invalid completion_source. Must be: guided, recorded, or manual"
      });
    }

    // Record completion
    const completion = await programService.recordModuleCompletion({
      user_id,
      content_id,
      completion_source,
      session_data: {
        ...session_data,
        webhook_timestamp: timestamp,
        received_at: new Date().toISOString()
      }
    });

    // Get updated progress for response
    const moduleDetails = await programService.getModuleDetails(content_id);

    console.log(`Module completion recorded: ${content_id} for user ${user_id}`);

    return res.status(200).json({
      success: true,
      completion: {
        id: completion.id,
        content_id: completion.content_id,
        completed_at: completion.completed_at,
        module_title: moduleDetails?.title || "Unknown Module"
      },
      message: "Module completion recorded successfully"
    });

  } catch (error) {
    console.error("Error processing module completion webhook:", error);
    
    return res.status(500).json({
      error: "Internal server error",
      message: error instanceof Error ? error.message : "Unknown error"
    });
  }
}
