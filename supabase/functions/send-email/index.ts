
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

interface TarventEmailData {
  to: string;
  subject: string;
  templateId?: string;
  variables?: Record<string, any>;
  html?: string;
  text?: string;
}

async function handler(req: Request): Promise<Response> {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // Get Tarvent credentials from Edge Function secrets
    const tarventApiKey = Deno.env.get("TARVENT_API_KEY");
    const tarventApiUrl = Deno.env.get("TARVENT_API_URL") || "https://api.tarvent.com/v1";
    const appUrl = Deno.env.get("APP_URL") || "https://app.thrivewealthylife.com";

    if (!tarventApiKey) {
      console.error("[Send Email] Tarvent API key not configured");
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

    let emailData: TarventEmailData;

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

    // Send email to Tarvent
    console.log(`[Send Email] Sending ${type} email to: ${to}`);
    
    const response = await fetch(`${tarventApiUrl}/emails/transactional`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${tarventApiKey}`,
      },
      body: JSON.stringify(emailData),
    });

    const result = await response.json();

    if (!response.ok) {
      console.error("[Send Email] Tarvent API error:", result);
      return new Response(
        JSON.stringify({
          success: false,
          error: result.message || `Tarvent API error: ${response.status}`,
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

serve(handler);
