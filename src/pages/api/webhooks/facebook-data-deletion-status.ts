
import type { NextApiRequest, NextApiResponse } from "next";
import { createClient } from "@supabase/supabase-js";

/**
 * Facebook Data Deletion Status Endpoint
 * 
 * This endpoint allows Facebook to check the status of a data deletion request.
 * The URL for this endpoint is returned in the data deletion callback response.
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { id } = req.query;

    if (!id || typeof id !== "string") {
      return res.status(400).json({ error: "Missing or invalid confirmation code" });
    }

    // Create a server-side Supabase client
    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    // Look up the deletion request
    const { data: request, error } = await supabaseAdmin
      .from("data_deletion_requests")
      .select("*")
      .eq("confirmation_code", id)
      .single();

    if (error || !request) {
      return res.status(404).json({ 
        error: "Deletion request not found",
        message: "The confirmation code is invalid or the request has expired." 
      });
    }

    // Return status information
    return res.status(200).json({
      confirmation_code: request.confirmation_code,
      status: request.status,
      requested_at: request.requested_at,
      completed_at: request.completed_at,
      message: request.status === "completed" 
        ? "Your data has been successfully deleted from our systems."
        : "Your data deletion request is being processed.",
    });
  } catch (error) {
    console.error("[Facebook Data Deletion Status] Error:", error);
    return res.status(500).json({ 
      error: "Internal server error",
      message: "An error occurred while checking the deletion status." 
    });
  }
}
