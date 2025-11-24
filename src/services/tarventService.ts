
import { supabase } from "@/integrations/supabase/client";

interface TransactionalEmailData {
  to: string;
  subject: string;
  templateId?: string;
  variables?: Record<string, any>;
  html?: string;
  text?: string;
}

interface TarventResponse {
  success: boolean;
  data?: any;
  error?: string;
}

/**
 * Tarvent Transactional Email Service
 * Handles transactional email delivery (welcome, password reset, order confirmations)
 * NOT for marketing/campaign emails
 */
export const tarventService = {
  /**
   * Get Tarvent API credentials from environment
   */
  getCredentials() {
    const apiKey = process.env.NEXT_PUBLIC_TARVENT_API_KEY;
    const apiUrl = process.env.NEXT_PUBLIC_TARVENT_API_URL || "https://api.tarvent.com/v1";
    
    if (!apiKey) {
      console.warn("[Tarvent] API key not configured - transactional emails will not be sent");
      return null;
    }
    
    return { apiKey, apiUrl };
  },

  /**
   * Send a transactional email via Tarvent
   */
  async sendTransactionalEmail(emailData: TransactionalEmailData): Promise<TarventResponse> {
    try {
      const credentials = this.getCredentials();
      if (!credentials) {
        return {
          success: false,
          error: "Tarvent not configured",
        };
      }

      const { apiKey, apiUrl } = credentials;
      
      const response = await fetch(`${apiUrl}/emails/transactional`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`,
        },
        body: JSON.stringify(emailData),
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.message || `Tarvent API error: ${response.status}`,
        };
      }

      return {
        success: true,
        data,
      };
    } catch (error) {
      console.error("[Tarvent] Failed to send transactional email:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  },

  /**
   * Send welcome email to new user
   */
  async sendWelcomeEmail(email: string, firstName?: string): Promise<void> {
    try {
      const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://app.thrivewealthylife.com";
      
      const result = await this.sendTransactionalEmail({
        to: email,
        subject: "Welcome to Thrive Wealthy Life! 🌟",
        templateId: "welcome_email", // Your Tarvent template ID
        variables: {
          first_name: firstName || "Friend",
          app_url: appUrl,
          login_url: `${appUrl}/login`,
          support_email: "support@thrivewealthylife.com",
        },
      });

      if (!result.success) {
        console.error("[Tarvent] Failed to send welcome email:", result.error);
      } else {
        console.log("[Tarvent] Welcome email sent successfully to:", email);
      }
    } catch (error) {
      console.error("[Tarvent] Error sending welcome email:", error);
    }
  },

  /**
   * Send password reset email
   */
  async sendPasswordResetEmail(email: string, resetLink: string): Promise<void> {
    try {
      const result = await this.sendTransactionalEmail({
        to: email,
        subject: "Reset Your Password - Thrive Wealthy Life",
        templateId: "password_reset", // Your Tarvent template ID
        variables: {
          reset_link: resetLink,
          support_email: "support@thrivewealthylife.com",
        },
      });

      if (!result.success) {
        console.error("[Tarvent] Failed to send password reset email:", result.error);
      }
    } catch (error) {
      console.error("[Tarvent] Error sending password reset email:", error);
    }
  },

  /**
   * Send order confirmation email after purchase
   */
  async sendOrderConfirmationEmail(
    email: string,
    orderDetails: {
      orderId: string;
      planName: string;
      amount: number;
      currency: string;
      firstName?: string;
    }
  ): Promise<void> {
    try {
      const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://app.thrivewealthylife.com";
      
      const result = await this.sendTransactionalEmail({
        to: email,
        subject: `Order Confirmation - ${orderDetails.planName}`,
        templateId: "order_confirmation", // Your Tarvent template ID
        variables: {
          first_name: orderDetails.firstName || "Friend",
          order_id: orderDetails.orderId,
          plan_name: orderDetails.planName,
          amount: (orderDetails.amount / 100).toFixed(2),
          currency: orderDetails.currency.toUpperCase(),
          app_url: appUrl,
          support_email: "support@thrivewealthylife.com",
        },
      });

      if (!result.success) {
        console.error("[Tarvent] Failed to send order confirmation:", result.error);
      } else {
        console.log("[Tarvent] Order confirmation sent to:", email);
      }
    } catch (error) {
      console.error("[Tarvent] Error sending order confirmation:", error);
    }
  },

  /**
   * Send account upgrade confirmation email
   */
  async sendUpgradeConfirmationEmail(
    email: string,
    planName: string,
    firstName?: string
  ): Promise<void> {
    try {
      const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://app.thrivewealthylife.com";
      
      const result = await this.sendTransactionalEmail({
        to: email,
        subject: `Welcome to ${planName}! 🎉`,
        templateId: "upgrade_confirmation", // Your Tarvent template ID
        variables: {
          first_name: firstName || "Friend",
          plan_name: planName,
          app_url: appUrl,
          features_url: `${appUrl}/explore`,
          support_email: "support@thrivewealthylife.com",
        },
      });

      if (!result.success) {
        console.error("[Tarvent] Failed to send upgrade confirmation:", result.error);
      }
    } catch (error) {
      console.error("[Tarvent] Error sending upgrade confirmation:", error);
    }
  },

  /**
   * Send generic notification email
   */
  async sendNotificationEmail(
    email: string,
    subject: string,
    message: string
  ): Promise<void> {
    try {
      const result = await this.sendTransactionalEmail({
        to: email,
        subject,
        html: message,
        text: message.replace(/<[^>]*>/g, ""), // Strip HTML for text version
      });

      if (!result.success) {
        console.error("[Tarvent] Failed to send notification email:", result.error);
      }
    } catch (error) {
      console.error("[Tarvent] Error sending notification email:", error);
    }
  },
};
