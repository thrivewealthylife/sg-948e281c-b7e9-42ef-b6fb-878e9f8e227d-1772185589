import type { NextApiRequest, NextApiResponse } from "next";
import { emailService } from "@/services/emailService";

/**
 * Test endpoint for Email service integration
 * Tests email delivery with configured provider (Resend or SendGrid)
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { emailType, recipientEmail } = req.body;

    if (!recipientEmail) {
      return res.status(400).json({
        error: "Missing recipientEmail",
        example: { emailType: "welcome", recipientEmail: "your@email.com" }
      });
    }

    // Check email provider configuration
    const provider = process.env.EMAIL_PROVIDER;
    const hasResend = !!process.env.RESEND_API_KEY;
    const hasSendGrid = !!process.env.SENDGRID_API_KEY;

    if (!hasResend && !hasSendGrid) {
      return res.status(500).json({
        error: "Email provider not configured",
        details: "Neither RESEND_API_KEY nor SENDGRID_API_KEY is set",
        setup: {
          resend: "Add RESEND_API_KEY and set EMAIL_PROVIDER=resend",
          sendgrid: "Add SENDGRID_API_KEY and set EMAIL_PROVIDER=sendgrid"
        }
      });
    }

    const emailFrom = process.env.EMAIL_FROM || "Thrive Wealthy Life <no-reply@thrivewealthylife.com>";

    // Send test email based on type
    let result;
    switch (emailType) {
      case "welcome":
        result = await emailService.sendWelcomeEmail(
          recipientEmail,
          "Test User",
          `test-${Date.now()}`
        );
        break;

      case "subscription":
        result = await emailService.sendSubscriptionConfirmationEmail(
          recipientEmail,
          "Premium Monthly",
          `${process.env.NEXT_PUBLIC_SITE_URL}/settings?tab=plans`,
          `test-${Date.now()}`
        );
        break;

      case "payment":
        result = await emailService.sendPaymentReceiptEmail(
          recipientEmail,
          {
            amount: "9.99",
            currency: "USD",
            invoiceNumber: `TEST-${Date.now()}`,
            paidAtIso: new Date().toISOString(),
            planName: "Premium Monthly",
          },
          `test-${Date.now()}`
        );
        break;

      case "reengagement":
        result = await emailService.sendReengagementEmail(
          recipientEmail,
          "Test User",
          [
            "Complete your daily affirmation",
            "Try a 5-minute meditation",
            "Update your vision board"
          ],
          `test-${Date.now()}`
        );
        break;

      default:
        return res.status(400).json({
          error: "Invalid emailType",
          validTypes: ["welcome", "subscription", "payment", "reengagement"]
        });
    }

    if (result.ok) {
      return res.status(200).json({
        success: true,
        emailType,
        recipient: recipientEmail,
        provider: provider || (hasResend ? "resend" : "sendgrid"),
        from: emailFrom,
        status: result.status,
        message: `Test ${emailType} email sent successfully`
      });
    } else {
      return res.status(result.status).json({
        success: false,
        error: result.error,
        emailType,
        recipient: recipientEmail,
      });
    }

  } catch (error: any) {
    console.error("[Email Test] Error:", error);
    return res.status(500).json({
      error: "Email test failed",
      details: error.message,
    });
  }
}