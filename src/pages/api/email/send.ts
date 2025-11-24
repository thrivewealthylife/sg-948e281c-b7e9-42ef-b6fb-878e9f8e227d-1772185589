
import type { NextApiRequest, NextApiResponse } from "next";

/**
 * Server-side Tarvent Email API
 * Securely sends transactional emails without exposing API keys to browser
 * 
 * SECURITY: This route should be rate-limited and validated in production
 */

interface EmailRequest {
  type: "welcome" | "order" | "password_reset" | "upgrade" | "notification";
  to: string;
  data: Record<string, any>;
}

interface TarventEmailData {
  to: string;
  subject: string;
  templateId?: string;
  variables?: Record<string, any>;
  html?: string;
  text?: string;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  // Only allow POST requests
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  // Get Tarvent credentials from SERVER environment (not browser)
  const apiKey = process.env.TARVENT_API_KEY;
  const apiUrl = process.env.TARVENT_API_URL || "https://api.tarvent.com/v1";

  if (!apiKey) {
    console.error("[Email API] Tarvent API key not configured");
    return res.status(500).json({ 
      success: false, 
      error: "Email service not configured" 
    });
  }

  const { type, to, data }: EmailRequest = req.body;

  if (!type || !to) {
    return res.status(400).json({ 
      success: false, 
      error: "Missing required fields: type, to" 
    });
  }

  try {
    let emailData: TarventEmailData;
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://app.thrivewealthylife.com";

    switch (type) {
      case "welcome":
        emailData = {
          to,
          subject: "Welcome to Thrive Wealthy Life! 🌟",
          templateId: "welcome_email",
          variables: {
            first_name: data.firstName || "Friend",
            app_url: appUrl,
            login_url: `${appUrl}/login`,
            support_email: "support@thrivewealthylife.com",
          },
        };
        break;

      case "order":
        emailData = {
          to,
          subject: `Order Confirmation - ${data.planName}`,
          templateId: "order_confirmation",
          variables: {
            first_name: data.firstName || "Friend",
            order_id: data.orderId,
            plan_name: data.planName,
            amount: ((data.amount || 0) / 100).toFixed(2),
            currency: (data.currency || "usd").toUpperCase(),
            app_url: appUrl,
            support_email: "support@thrivewealthylife.com",
          },
        };
        break;

      case "password_reset":
        emailData = {
          to,
          subject: "Reset Your Password - Thrive Wealthy Life",
          templateId: "password_reset",
          variables: {
            reset_link: data.resetLink,
            support_email: "support@thrivewealthylife.com",
          },
        };
        break;

      case "upgrade":
        emailData = {
          to,
          subject: `Welcome to ${data.planName}! 🎉`,
          templateId: "upgrade_confirmation",
          variables: {
            first_name: data.firstName || "Friend",
            plan_name: data.planName,
            app_url: appUrl,
            features_url: `${appUrl}/explore`,
            support_email: "support@thrivewealthylife.com",
          },
        };
        break;

      case "notification":
        emailData = {
          to,
          subject: data.subject || "Notification from Thrive Wealthy Life",
          html: data.html || data.message,
          text: data.text || (data.message || "").replace(/<[^>]*>/g, ""),
        };
        break;

      default:
        return res.status(400).json({ 
          success: false, 
          error: "Invalid email type" 
        });
    }

    // Send email to Tarvent
    const response = await fetch(`${apiUrl}/emails/transactional`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify(emailData),
    });

    const result = await response.json();

    if (!response.ok) {
      console.error("[Email API] Tarvent API error:", result);
      return res.status(response.status).json({
        success: false,
        error: result.message || `Tarvent API error: ${response.status}`,
      });
    }

    console.log(`[Email API] ${type} email sent successfully to: ${to}`);

    return res.status(200).json({
      success: true,
      message: `${type} email sent successfully`,
      data: result,
    });
  } catch (error: any) {
    console.error("[Email API] Error sending email:", error);
    return res.status(500).json({
      success: false,
      error: error.message || "Failed to send email",
    });
  }
}
