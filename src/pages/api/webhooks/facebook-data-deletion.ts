import type { NextApiRequest, NextApiResponse } from "next";
import crypto from "crypto";
import { supabase } from "@/integrations/supabase/client";
import { createClient } from "@supabase/supabase-js";

interface FacebookSignedRequest {
  user_id: string;
  algorithm: string;
  issued_at: number;
}

interface DeletionResponse {
  url: string;
  confirmation_code: string;
}

/**
 * Facebook Data Deletion Request Callback
 * 
 * This endpoint handles data deletion requests from Facebook as required by their platform policy.
 * When a user removes your app or deletes their Facebook account, Facebook will send a signed request here.
 * 
 * Facebook also sends GET requests to verify the URL is valid before accepting it.
 * 
 * @see https://developers.facebook.com/docs/development/create-an-app/app-dashboard/data-deletion-callback
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<DeletionResponse | { error: string } | { status: string; message: string }>
) {
  // Handle GET requests from Facebook for URL verification
  if (req.method === "GET") {
    console.log("[Facebook Data Deletion] GET request received - Facebook URL verification");
    return res.status(200).json({ 
      status: "ok",
      message: "Facebook Data Deletion Callback endpoint is active and ready to receive deletion requests."
    });
  }

  // Only accept POST requests for actual deletion
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { signed_request } = req.body;

    if (!signed_request) {
      console.error("[Facebook Data Deletion] Missing signed_request");
      return res.status(400).json({ error: "Missing signed_request parameter" });
    }

    // Facebook App Secret from environment variables
    const appSecret = process.env.FACEBOOK_APP_SECRET;
    if (!appSecret) {
      console.error("[Facebook Data Deletion] FACEBOOK_APP_SECRET not configured");
      return res.status(500).json({ error: "Server configuration error" });
    }

    // Parse and verify the signed request
    const userData = parseSignedRequest(signed_request, appSecret);
    
    if (!userData) {
      console.error("[Facebook Data Deletion] Invalid signed request");
      return res.status(400).json({ error: "Invalid signed request" });
    }

    const { user_id } = userData;
    console.log(`[Facebook Data Deletion] Processing deletion request for Facebook user: ${user_id}`);

    // Create a server-side Supabase client with service role key for admin operations
    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    // Find the user by their Facebook user ID in our database
    const { data: profiles, error: findError } = await supabaseAdmin
      .from("profiles")
      .select("id, email")
      .eq("provider_user_id", user_id)
      .single();

    if (findError || !profiles) {
      console.log(`[Facebook Data Deletion] User not found for Facebook ID: ${user_id}`);
      // Still return success - user might have already been deleted
      const confirmationCode = generateConfirmationCode(user_id);
      return res.status(200).json({
        url: `${process.env.NEXT_PUBLIC_SITE_URL}/api/webhooks/facebook-data-deletion-status?id=${confirmationCode}`,
        confirmation_code: confirmationCode,
      });
    }

    const userId = profiles.id;
    console.log(`[Facebook Data Deletion] Found user: ${userId} (${profiles.email})`);

    // Delete user data across all tables
    await deleteUserData(supabaseAdmin, userId);

    // Delete the user account from Supabase Auth
    const { error: deleteAuthError } = await supabaseAdmin.auth.admin.deleteUser(userId);
    
    if (deleteAuthError) {
      console.error(`[Facebook Data Deletion] Error deleting auth user:`, deleteAuthError);
      // Continue anyway - we've deleted the data
    }

    console.log(`[Facebook Data Deletion] Successfully processed deletion for user: ${userId}`);

    // Generate a unique confirmation code
    const confirmationCode = generateConfirmationCode(user_id);

    // Store the deletion request in the database for audit trail
    await supabaseAdmin.from("data_deletion_requests").insert({
      facebook_user_id: user_id,
      user_id: userId,
      confirmation_code: confirmationCode,
      status: "completed",
      requested_at: new Date().toISOString(),
    });

    // Return the required response format
    return res.status(200).json({
      url: `${process.env.NEXT_PUBLIC_SITE_URL}/api/webhooks/facebook-data-deletion-status?id=${confirmationCode}`,
      confirmation_code: confirmationCode,
    });
  } catch (error) {
    console.error("[Facebook Data Deletion] Unexpected error:", error);
    return res.status(500).json({ 
      error: error instanceof Error ? error.message : "Internal server error" 
    });
  }
}

/**
 * Parse and verify Facebook's signed request
 */
function parseSignedRequest(
  signedRequest: string,
  appSecret: string
): FacebookSignedRequest | null {
  try {
    const [encodedSig, payload] = signedRequest.split(".");

    // Decode the signature
    const sig = base64UrlDecode(encodedSig);

    // Decode the data
    const data = JSON.parse(base64UrlDecode(payload));

    // Verify the signature using HMAC-SHA256
    const expectedSig = crypto
      .createHmac("sha256", appSecret)
      .update(payload)
      .digest();

    if (!crypto.timingSafeEqual(Buffer.from(sig), expectedSig)) {
      console.error("[Facebook Data Deletion] Signature verification failed");
      return null;
    }

    // Verify the algorithm
    if (data.algorithm?.toUpperCase() !== "HMAC-SHA256") {
      console.error("[Facebook Data Deletion] Invalid algorithm:", data.algorithm);
      return null;
    }

    return data as FacebookSignedRequest;
  } catch (error) {
    console.error("[Facebook Data Deletion] Error parsing signed request:", error);
    return null;
  }
}

/**
 * Base64 URL decode helper
 */
function base64UrlDecode(str: string): string {
  // Convert base64url to base64
  let base64 = str.replace(/-/g, "+").replace(/_/g, "/");
  
  // Pad with '=' if needed
  while (base64.length % 4) {
    base64 += "=";
  }

  return Buffer.from(base64, "base64").toString("utf-8");
}

/**
 * Generate a unique confirmation code
 */
function generateConfirmationCode(userId: string): string {
  const timestamp = Date.now();
  const random = crypto.randomBytes(8).toString("hex");
  return crypto
    .createHash("sha256")
    .update(`${userId}-${timestamp}-${random}`)
    .digest("hex")
    .substring(0, 32);
}

/**
 * Delete all user data from the database
 */
async function deleteUserData(supabaseAdmin: any, userId: string): Promise<void> {
  console.log(`[Facebook Data Deletion] Deleting data for user: ${userId}`);

  // Delete data in order to respect foreign key constraints
  const tables = [
    "affirmation_favorites",
    "affirmation_reviews",
    "ai_coaching_sessions",
    "backup_logs",
    "cart_items",
    "coupon_usage",
    "daily_sessions",
    "device_access_logs",
    "documents",
    "email_logs",
    "gratitude_favorites",
    "gratitude_journal",
    "habit_completions",
    "habits",
    "lesson_progress",
    "meditation_favorites",
    "noem_webhooks",
    "orders",
    "pillar_progress",
    "profiles",
    "user_content",
    "user_goals",
    "vision_boards",
    "webhook_logs",
  ];

  for (const table of tables) {
    try {
      const { error } = await supabaseAdmin
        .from(table)
        .delete()
        .eq("user_id", userId);

      if (error) {
        console.error(`[Facebook Data Deletion] Error deleting from ${table}:`, error);
      } else {
        console.log(`[Facebook Data Deletion] Deleted data from ${table}`);
      }
    } catch (error) {
      console.error(`[Facebook Data Deletion] Exception deleting from ${table}:`, error);
    }
  }

  console.log(`[Facebook Data Deletion] Data deletion completed for user: ${userId}`);
}
