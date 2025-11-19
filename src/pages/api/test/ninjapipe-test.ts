import type { NextApiRequest, NextApiResponse } from "next";
import { ninjaPipeService } from "@/services/ninjaPipeService";

/**
 * Test endpoint for NinjaPipe CRM integration
 * Tests lead creation and event tracking
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { action, email, name, userId, eventName } = req.body;

    // Check if NinjaPipe is configured
    if (!ninjaPipeService.isConfigured()) {
      return res.status(500).json({
        error: "NinjaPipe not configured",
        details: "NINJAPIPE_API_KEY environment variable is missing",
        setup: "Add NINJAPIPE_API_KEY to your environment variables"
      });
    }

    if (action === "createLead") {
      // Test lead creation
      const result = await ninjaPipeService.createLead({
        email: email || "test@example.com",
        name: name || "Test User",
        tags: ["test_lead", "from_integration_test"],
        customFields: {
          source: "Integration Test",
          test_mode: true,
          timestamp: new Date().toISOString(),
        }
      });

      return res.status(200).json({
        success: true,
        action: "createLead",
        result,
        leadId: result.leadId,
        message: "Lead created successfully in NinjaPipe"
      });
    }

    if (action === "trackEvent") {
      // Test event tracking
      await ninjaPipeService.trackEvent(
        eventName || "test_event",
        {
          userId: userId || "test_user_123",
          email: email || "test@example.com",
          test_mode: true,
          timestamp: new Date().toISOString(),
          source: "Integration Test"
        }
      );

      return res.status(200).json({
        success: true,
        action: "trackEvent",
        eventName: eventName || "test_event",
        message: "Event tracked successfully in NinjaPipe"
      });
    }

    return res.status(400).json({
      error: "Invalid action",
      validActions: ["createLead", "trackEvent"]
    });

  } catch (error: any) {
    console.error("[NinjaPipe Test] Error:", error);
    return res.status(500).json({
      error: "NinjaPipe test failed",
      details: error.message,
      response: error.data || null,
    });
  }
}