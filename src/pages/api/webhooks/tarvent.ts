
import type { NextApiRequest, NextApiResponse } from "next";
import { supabase } from "@/integrations/supabase/client";

/**
 * Tarvent Webhook Handler
 * Processes email events from Tarvent (opens, clicks, bounces, unsubscribes)
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const event = req.body;
    
    console.log("[Tarvent Webhook] Received event:", event.type);

    switch (event.type) {
      case "email.opened":
        await handleEmailOpened(event);
        break;
      
      case "email.clicked":
        await handleEmailClicked(event);
        break;
      
      case "email.bounced":
        await handleEmailBounced(event);
        break;
      
      case "contact.unsubscribed":
        await handleContactUnsubscribed(event);
        break;
      
      default:
        console.log("[Tarvent Webhook] Unhandled event type:", event.type);
    }

    return res.status(200).json({ received: true });
  } catch (error) {
    console.error("[Tarvent Webhook] Error processing webhook:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
}

async function handleEmailOpened(event: any) {
  const { email, campaign_id, opened_at } = event.data;
  
  console.log("[Tarvent] Email opened:", email, campaign_id);
  
  // Track engagement in your database
  try {
    const { data: profile } = await supabase
      .from("profiles")
      .select("id")
      .eq("email", email)
      .single();

    if (profile) {
      // Update last engagement timestamp
      await supabase
        .from("profiles")
        .update({ last_email_engagement: opened_at })
        .eq("id", profile.id);
    }
  } catch (error) {
    console.error("[Tarvent] Error tracking email open:", error);
  }
}

async function handleEmailClicked(event: any) {
  const { email, campaign_id, link_url, clicked_at } = event.data;
  
  console.log("[Tarvent] Email link clicked:", email, link_url);
  
  // Track click engagement
  try {
    const { data: profile } = await supabase
      .from("profiles")
      .select("id")
      .eq("email", email)
      .single();

    if (profile) {
      await supabase
        .from("profiles")
        .update({ last_email_engagement: clicked_at })
        .eq("id", profile.id);
    }
  } catch (error) {
    console.error("[Tarvent] Error tracking email click:", error);
  }
}

async function handleEmailBounced(event: any) {
  const { email, bounce_type, bounce_reason } = event.data;
  
  console.log("[Tarvent] Email bounced:", email, bounce_type);
  
  // Mark email as bounced in database
  try {
    const { data: profile } = await supabase
      .from("profiles")
      .select("id")
      .eq("email", email)
      .single();

    if (profile) {
      await supabase
        .from("profiles")
        .update({ 
          email_bounced: true,
          email_bounce_reason: bounce_reason 
        })
        .eq("id", profile.id);
    }
  } catch (error) {
    console.error("[Tarvent] Error marking email as bounced:", error);
  }
}

async function handleContactUnsubscribed(event: any) {
  const { email, unsubscribed_at } = event.data;
  
  console.log("[Tarvent] Contact unsubscribed:", email);
  
  // Update unsubscribe status
  try {
    const { data: profile } = await supabase
      .from("profiles")
      .select("id")
      .eq("email", email)
      .single();

    if (profile) {
      await supabase
        .from("profiles")
        .update({ 
          email_unsubscribed: true,
          email_unsubscribed_at: unsubscribed_at 
        })
        .eq("id", profile.id);
    }
  } catch (error) {
    console.error("[Tarvent] Error marking contact as unsubscribed:", error);
  }
}
