
import type { NextApiRequest, NextApiResponse } from "next";
import { createClient } from "@supabase/supabase-js";

// Server-side Supabase client with service role
const getServiceClient = () => {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  
  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error("Missing Supabase configuration for OAuth");
  }
  
  return createClient(supabaseUrl, supabaseServiceKey);
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { token, token_type_hint } = req.body;

    if (!token) {
      return res.status(400).json({
        error: "invalid_request",
        error_description: "Missing token parameter",
      });
    }

    const serviceClient = getServiceClient();
    let revoked = false;

    // Try to revoke as access token
    if (!token_type_hint || token_type_hint === "access_token") {
      const { error: accessError } = await serviceClient
        .from("oauth_access_tokens")
        .update({ revoked: true })
        .eq("token", token);

      if (!accessError) {
        revoked = true;
      }
    }

    // Try to revoke as refresh token
    if (!token_type_hint || token_type_hint === "refresh_token") {
      const { error: refreshError } = await serviceClient
        .from("oauth_refresh_tokens")
        .update({ revoked: true })
        .eq("token", token);

      if (!refreshError) {
        revoked = true;
      }
    }

    // RFC 7009 specifies that the revocation endpoint should return 200
    // even if the token doesn't exist or is already revoked
    return res.status(200).json({ success: true });
  } catch (error) {
    console.error("OAuth revoke error:", error);
    return res.status(500).json({
      error: "server_error",
      error_description: "Internal server error",
    });
  }
}
