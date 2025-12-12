import type { NextApiRequest, NextApiResponse } from "next";
import { setSecurityHeaders, requireMethod } from "@/lib/security";
import { 
  sendWelcomeEmail, 
  sendPasswordResetEmail,
  sendSubscriptionConfirmationEmail,
  sendPaymentReceiptEmail,
  sendOrderConfirmationEmail
} from "@/services/emailService";

/**
 * Email Testing Endpoint
 * IMPORTANT: Disable this in production or add strong authentication
 * 
 * Usage:
 * POST /api/email/test
 * Body: {
 *   "type": "welcome" | "password-reset" | "subscription" | "payment" | "order",
 *   "to": "test@example.com",
 *   "params": { ... } // Optional params for each email type
 * }
 */

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  setSecurityHeaders(res);
  if (!requireMethod(req, res, ["POST"])) return;

  // SECURITY: Only allow in development or with admin authentication
  const isDevelopment = process.env.NODE_ENV === "development";
  const testSecret = process.env.EMAIL_TEST_SECRET; // Set this to a strong secret in production
  
  if (!isDevelopment) {
    const providedSecret = req.headers["x-test-secret"] || req.body.testSecret;
    if (!testSecret || providedSecret !== testSecret) {
      res.status(403).json({ 
        error: "Forbidden: Email testing disabled in production", 
        hint: "Set EMAIL_TEST_SECRET environment variable and provide it in x-test-secret header" 
      });
      return;
    }
  }

  const { type, to, params = {} } = req.body;

  if (!type || !to) {
    res.status(400).json({ 
      error: "Missing required fields",
      required: ["type", "to"],
      example: {
        type: "welcome",
        to: "test@example.com",
        params: {}
      }
    });
    return;
  }

  let result;
  try {
    switch (type) {
      case "welcome":
        result = await sendWelcomeEmail(
          to, 
          params.name || "Test User",
          `test-welcome-${Date.now()}`
        );
        break;

      case "password-reset":
        const resetUrl = params.resetUrl || "https://app.thrivewealthylife.com/reset-password?token=test-token-123";
        result = await sendPasswordResetEmail(
          to,
          resetUrl,
          `test-reset-${Date.now()}`
        );
        break;

      case "subscription":
        result = await sendSubscriptionConfirmationEmail(
          to,
          params.planName || "Premium Monthly",
          params.manageUrl || "https://app.thrivewealthylife.com/settings?tab=billing",
          `test-subscription-${Date.now()}`
        );
        break;

      case "payment":
        result = await sendPaymentReceiptEmail(
          to,
          {
            amount: params.amount || "29.99",
            currency: params.currency || "USD",
            invoiceNumber: params.invoiceNumber || `INV-${Date.now()}`,
            paidAtIso: params.paidAtIso || new Date().toISOString(),
            planName: params.planName || "Premium Monthly"
          },
          `test-payment-${Date.now()}`
        );
        break;

      case "order":
        result = await sendOrderConfirmationEmail(
          to,
          {
            orderNumber: params.orderNumber || `ORD-${Date.now()}`,
            items: params.items || [
              { name: "Premium Monthly Subscription", quantity: 1, price: "29.99" }
            ],
            total: params.total || "29.99",
            currency: params.currency || "USD"
          },
          `test-order-${Date.now()}`
        );
        break;

      default:
        res.status(400).json({ 
          error: "Invalid email type",
          validTypes: ["welcome", "password-reset", "subscription", "payment", "order"]
        });
        return;
    }

    if (result.ok) {
      res.status(200).json({ 
        success: true, 
        message: `Test ${type} email sent to ${to}`,
        status: result.status
      });
    } else {
      res.status(result.status).json({ 
        success: false, 
        error: result.error,
        hint: "Check your email provider configuration in .env.local"
      });
    }
  } catch (error) {
    console.error("[Email Test] Error:", error);
    res.status(500).json({ 
      success: false, 
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
}