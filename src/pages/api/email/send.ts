import type { NextApiRequest, NextApiResponse } from "next";

/**
 * Server-side Resend Email API
 * 
 * This endpoint handles sending transactional emails via Resend.
 * It's a server-side endpoint to keep the Resend API key secure.
 * 
 * Usage:
 *   POST /api/email/send
 *   Body: { type: "welcome" | "order" | "password_reset" | "upgrade" | "notification", to: string, data: {...} }
 */

interface ResendEmailData {
  from: string;
  to: string;
  subject: string;
  html: string;
  reply_to?: string;
}

interface EmailRequest {
  type: "welcome" | "order" | "password_reset" | "upgrade" | "notification";
  to: string;
  data: Record<string, any>;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    // Get Resend credentials from SERVER environment
    const apiKey = process.env.RESEND_API_KEY;
    const emailFrom = process.env.EMAIL_FROM || "Thrive Wealthy Life <noreply@thrivewealthylife.com>";
    const replyTo = process.env.EMAIL_REPLY_TO || "support@thrivewealthylife.com";
    const appUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://app.thrivewealthylife.com";

    if (!apiKey) {
      console.error("[Email API] Resend API key not configured");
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

    let emailData: ResendEmailData;

    // Generate email content based on type
    switch (type) {
      case "welcome":
        emailData = {
          from: emailFrom,
          to,
          subject: "Welcome to Thrive Wealthy Life! 🌟",
          html: generateWelcomeEmail(data.firstName || "Friend", appUrl),
          reply_to: replyTo,
        };
        break;

      case "order":
        emailData = {
          from: emailFrom,
          to,
          subject: `Order Confirmation - ${data.planName}`,
          html: generateOrderEmail(data, appUrl),
          reply_to: replyTo,
        };
        break;

      case "password_reset":
        emailData = {
          from: emailFrom,
          to,
          subject: "Reset Your Password - Thrive Wealthy Life",
          html: generatePasswordResetEmail(data.resetLink),
          reply_to: replyTo,
        };
        break;

      case "upgrade":
        emailData = {
          from: emailFrom,
          to,
          subject: `Welcome to ${data.planName}! 🎉`,
          html: generateUpgradeEmail(data, appUrl),
          reply_to: replyTo,
        };
        break;

      case "notification":
        emailData = {
          from: emailFrom,
          to,
          subject: data.subject || "Notification from Thrive Wealthy Life",
          html: data.html || `<p>${data.message || ""}</p>`,
          reply_to: replyTo,
        };
        break;

      default:
        return res.status(400).json({ 
          success: false, 
          error: "Invalid email type" 
        });
    }

    // Send email to Resend
    console.log(`[Email API] Sending ${type} email to: ${to}`);
    
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify(emailData),
    });

    const result = await response.json();

    if (!response.ok) {
      console.error("[Email API] Resend API error:", result);
      return res.status(response.status).json({
        success: false,
        error: result.message || `Resend API error: ${response.status}`,
      });
    }

    console.log(`[Email API] ${type} email sent successfully to: ${to}`);

    return res.status(200).json({
      success: true,
      message: `${type} email sent successfully`,
      data: result,
    });
  } catch (error: any) {
    console.error("[Email API] Error:", error);
    return res.status(500).json({
      success: false,
      error: error.message || "Failed to send email",
    });
  }
}

// Email template generators (same as Edge Function)
function generateWelcomeEmail(firstName: string, appUrl: string): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Welcome to Thrive Wealthy Life</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
    <h1 style="color: white; margin: 0; font-size: 28px;">Welcome to Thrive Wealthy Life! 🌟</h1>
  </div>
  
  <div style="background: #ffffff; padding: 30px; border: 1px solid #e0e0e0; border-top: none; border-radius: 0 0 10px 10px;">
    <p style="font-size: 18px; margin-bottom: 20px;">Hi ${firstName},</p>
    
    <p style="margin-bottom: 15px;">We're thrilled to have you join our community of conscious manifestors and wealth builders!</p>
    
    <p style="margin-bottom: 15px;">Your journey to financial freedom and abundant living starts now.</p>
    
    <div style="text-align: center; margin: 30px 0;">
      <a href="${appUrl}/today" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">Start Your Journey</a>
    </div>
    
    <p style="margin-bottom: 0;">To your success,<br><strong>The Thrive Wealthy Life Team</strong></p>
  </div>
  
  <div style="text-align: center; padding: 20px; color: #666; font-size: 12px;">
    <p>© 2025 Thrive Wealthy Life. All rights reserved.</p>
  </div>
</body>
</html>
  `;
}

function generateOrderEmail(data: any, appUrl: string): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Order Confirmation</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
    <h1 style="color: white; margin: 0; font-size: 28px;">Order Confirmed! 🎉</h1>
  </div>
  
  <div style="background: #ffffff; padding: 30px; border: 1px solid #e0e0e0; border-top: none; border-radius: 0 0 10px 10px;">
    <p style="font-size: 18px; margin-bottom: 20px;">Hi ${data.firstName || "Friend"},</p>
    
    <p style="margin-bottom: 20px;">Thank you for your purchase! Your order has been confirmed.</p>
    
    <div style="background: #f7f7f7; padding: 20px; border-radius: 5px; margin-bottom: 20px;">
      <h3 style="margin-top: 0;">Order Details</h3>
      <p style="margin: 5px 0;"><strong>Plan:</strong> ${data.planName}</p>
      <p style="margin: 5px 0;"><strong>Amount:</strong> ${((data.amount || 0) / 100).toFixed(2)} ${(data.currency || "USD").toUpperCase()}</p>
    </div>
    
    <div style="text-align: center; margin: 30px 0;">
      <a href="${appUrl}/explore" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">Access Your Content</a>
    </div>
    
    <p style="margin-bottom: 0;">Thank you for choosing Thrive Wealthy Life!<br><strong>The Thrive Wealthy Life Team</strong></p>
  </div>
  
  <div style="text-align: center; padding: 20px; color: #666; font-size: 12px;">
    <p>© 2025 Thrive Wealthy Life. All rights reserved.</p>
  </div>
</body>
</html>
  `;
}

function generatePasswordResetEmail(resetLink: string): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Reset Your Password</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
    <h1 style="color: white; margin: 0; font-size: 28px;">Password Reset Request</h1>
  </div>
  
  <div style="background: #ffffff; padding: 30px; border: 1px solid #e0e0e0; border-top: none; border-radius: 0 0 10px 10px;">
    <p style="font-size: 18px; margin-bottom: 20px;">Hi there,</p>
    
    <p style="margin-bottom: 20px;">We received a request to reset your password.</p>
    
    <div style="text-align: center; margin: 30px 0;">
      <a href="${resetLink}" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">Reset Password</a>
    </div>
    
    <p style="margin-bottom: 15px; color: #666; font-size: 14px;">If you didn't request this, you can safely ignore this email.</p>
    
    <p style="margin-bottom: 0;">Stay secure,<br><strong>The Thrive Wealthy Life Team</strong></p>
  </div>
  
  <div style="text-align: center; padding: 20px; color: #666; font-size: 12px;">
    <p>© 2025 Thrive Wealthy Life. All rights reserved.</p>
  </div>
</body>
</html>
  `;
}

function generateUpgradeEmail(data: any, appUrl: string): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Welcome to ${data.planName}</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
    <h1 style="color: white; margin: 0; font-size: 28px;">Welcome to ${data.planName}! 🎉</h1>
  </div>
  
  <div style="background: #ffffff; padding: 30px; border: 1px solid #e0e0e0; border-top: none; border-radius: 0 0 10px 10px;">
    <p style="font-size: 18px; margin-bottom: 20px;">Hi ${data.firstName || "Friend"},</p>
    
    <p style="margin-bottom: 20px;">Congratulations on upgrading to ${data.planName}!</p>
    
    <div style="text-align: center; margin: 30px 0;">
      <a href="${appUrl}/explore" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">Explore Premium Features</a>
    </div>
    
    <p style="margin-bottom: 0;">To your continued success,<br><strong>The Thrive Wealthy Life Team</strong></p>
  </div>
  
  <div style="text-align: center; padding: 20px; color: #666; font-size: 12px;">
    <p>© 2025 Thrive Wealthy Life. All rights reserved.</p>
  </div>
</body>
</html>
  `;
}