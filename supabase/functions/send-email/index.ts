import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

// CORS headers
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

interface EmailRequest {
  type: "welcome" | "order" | "password_reset" | "upgrade" | "notification";
  to: string;
  data: Record<string, any>;
}

interface ResendEmailData {
  from: string;
  to: string;
  subject: string;
  html: string;
  reply_to?: string;
}

async function handler(req: Request): Promise<Response> {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // Get Resend credentials from Edge Function secrets
    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    const emailFrom = Deno.env.get("EMAIL_FROM") || "Thrive Wealthy Life <maf@app.thrivewealthylife.com>";
    const replyTo = Deno.env.get("EMAIL_REPLY_TO") || "maf@app.thrivewealthylife.com";
    const appUrl = Deno.env.get("APP_URL") || "https://app.thrivewealthylife.com";

    if (!resendApiKey) {
      console.error("[Send Email] Resend API key not configured");
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: "Email service not configured" 
        }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const { type, to, data }: EmailRequest = await req.json();

    if (!type || !to) {
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: "Missing required fields: type, to" 
        }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    let emailData: ResendEmailData;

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
        return new Response(
          JSON.stringify({ 
            success: false, 
            error: "Invalid email type" 
          }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
    }

    // Send email via Resend
    console.log(`[Send Email] Sending ${type} email to: ${to}`);
    
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${resendApiKey}`,
      },
      body: JSON.stringify(emailData),
    });

    const result = await response.json();

    if (!response.ok) {
      console.error("[Send Email] Resend API error:", result);
      return new Response(
        JSON.stringify({
          success: false,
          error: result.message || `Resend API error: ${response.status}`,
        }),
        {
          status: response.status,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    console.log(`[Send Email] ${type} email sent successfully to: ${to}`);

    return new Response(
      JSON.stringify({
        success: true,
        message: `${type} email sent successfully`,
        data: result,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error: any) {
    console.error("[Send Email] Error:", error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || "Failed to send email",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
}

// Email templates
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
    
    <p style="margin-bottom: 15px;">Your journey to financial freedom and abundant living starts now. Here's what you can do next:</p>
    
    <ul style="margin-bottom: 20px; padding-left: 20px;">
      <li style="margin-bottom: 10px;">Complete your profile to personalize your experience</li>
      <li style="margin-bottom: 10px;">Explore our 6 pillars of transformation</li>
      <li style="margin-bottom: 10px;">Start your first daily practice</li>
      <li style="margin-bottom: 10px;">Connect with our AI coach for personalized guidance</li>
    </ul>
    
    <div style="text-align: center; margin: 30px 0;">
      <a href="${appUrl}/today" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">Start Your Journey</a>
    </div>
    
    <p style="margin-bottom: 15px;">Need help getting started? Our support team is here for you at support@thrivewealthylife.com</p>
    
    <p style="margin-bottom: 0;">To your success,<br><strong>The Thrive Wealthy Life Team</strong></p>
  </div>
  
  <div style="text-align: center; padding: 20px; color: #666; font-size: 12px;">
    <p>© 2025 Thrive Wealthy Life. All rights reserved.</p>
    <p>This email was sent to you because you created an account at Thrive Wealthy Life.</p>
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
      <p style="margin: 5px 0;"><strong>Order ID:</strong> ${data.orderId}</p>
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
    
    <p style="margin-bottom: 20px;">We received a request to reset your password. Click the button below to create a new password:</p>
    
    <div style="text-align: center; margin: 30px 0;">
      <a href="${resetLink}" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">Reset Password</a>
    </div>
    
    <p style="margin-bottom: 15px; color: #666; font-size: 14px;">If you didn't request this, you can safely ignore this email. Your password won't be changed.</p>
    
    <p style="margin-bottom: 15px; color: #666; font-size: 14px;">This link will expire in 24 hours for security reasons.</p>
    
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
    
    <p style="margin-bottom: 20px;">Congratulations on upgrading to ${data.planName}! You now have access to exclusive features and content.</p>
    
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

serve(handler);
