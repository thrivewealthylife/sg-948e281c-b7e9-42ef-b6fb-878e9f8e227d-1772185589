
import type { NextApiRequest, NextApiResponse } from "next";
import { tarventService } from "@/services/tarventService";

/**
 * Tarvent Email Testing API
 * Allows manual testing of all transactional email types
 * 
 * Usage:
 * POST /api/test/tarvent-test
 * Body: { email: "test@example.com", type: "welcome" }
 * 
 * Available types: welcome, order, password_reset, upgrade, notification
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { email, type, ...customData } = req.body;

  if (!email) {
    return res.status(400).json({ error: "Email is required" });
  }

  if (!type) {
    return res.status(400).json({ error: "Email type is required (welcome, order, password_reset, upgrade, notification)" });
  }

  try {
    let result;

    switch (type) {
      case "welcome":
        await tarventService.sendWelcomeEmail(
          email,
          customData.firstName || "Test User"
        );
        result = { type: "welcome", email };
        break;

      case "order":
        await tarventService.sendOrderConfirmationEmail(email, {
          orderId: customData.orderId || "test_order_123",
          planName: customData.planName || "Premium Plan",
          amount: customData.amount || 9900,
          currency: customData.currency || "usd",
          firstName: customData.firstName || "Test"
        });
        result = { type: "order", email };
        break;

      case "password_reset":
        await tarventService.sendPasswordResetEmail(
          email,
          customData.resetLink || "https://app.thrivewealthylife.com/reset-password?token=test123"
        );
        result = { type: "password_reset", email };
        break;

      case "upgrade":
        await tarventService.sendUpgradeConfirmationEmail(
          email,
          customData.planName || "Premium Plan",
          customData.firstName || "Test"
        );
        result = { type: "upgrade", email };
        break;

      case "notification":
        await tarventService.sendNotificationEmail(
          email,
          customData.subject || "Test Notification",
          customData.message || "<p>This is a test notification from Thrive Wealthy Life.</p>"
        );
        result = { type: "notification", email };
        break;

      default:
        return res.status(400).json({ 
          error: "Invalid email type",
          validTypes: ["welcome", "order", "password_reset", "upgrade", "notification"]
        });
    }

    return res.status(200).json({ 
      success: true, 
      message: `${type} email sent successfully to ${email}`,
      data: result
    });
  } catch (error: any) {
    console.error("[Tarvent Test] Error sending email:", error);
    return res.status(500).json({ 
      success: false,
      error: "Failed to send email",
      details: error.message
    });
  }
}
