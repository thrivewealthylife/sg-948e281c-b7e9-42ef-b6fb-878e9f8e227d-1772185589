
/**
 * Tarvent Transactional Email Service
 * 
 * IMPORTANT: This service calls a server-side API route (/api/email/send)
 * instead of calling Tarvent directly. This keeps API keys secure on the server.
 * 
 * All transactional emails (welcome, order confirmation, password reset, etc.)
 * are sent through this service.
 */

interface TarventResponse {
  success: boolean;
  data?: any;
  error?: string;
}

export const tarventService = {
  /**
   * Internal helper to call server-side email API
   */
  async sendEmail(
    type: "welcome" | "order" | "password_reset" | "upgrade" | "notification",
    to: string,
    data: Record<string, any>
  ): Promise<TarventResponse> {
    try {
      const response = await fetch("/api/email/send", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ type, to, data }),
      });

      const result = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: result.error || `API error: ${response.status}`,
        };
      }

      return {
        success: true,
        data: result.data,
      };
    } catch (error) {
      console.error("[Tarvent] Failed to send email:", error);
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
      const result = await this.sendEmail("welcome", email, {
        firstName: firstName || "Friend",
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
      const result = await this.sendEmail("password_reset", email, {
        resetLink,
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
      const result = await this.sendEmail("order", email, {
        orderId: orderDetails.orderId,
        planName: orderDetails.planName,
        amount: orderDetails.amount,
        currency: orderDetails.currency,
        firstName: orderDetails.firstName || "Friend",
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
      const result = await this.sendEmail("upgrade", email, {
        planName,
        firstName: firstName || "Friend",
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
      const result = await this.sendEmail("notification", email, {
        subject,
        message,
        html: message,
        text: message.replace(/<[^>]*>/g, ""),
      });

      if (!result.success) {
        console.error("[Tarvent] Failed to send notification email:", result.error);
      }
    } catch (error) {
      console.error("[Tarvent] Error sending notification email:", error);
    }
  },
};
