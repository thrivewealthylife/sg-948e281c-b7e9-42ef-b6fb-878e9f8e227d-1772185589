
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

    // Check if token is an access token
    const { data: accessToken, error: accessError } = await serviceClient
      .from("oauth_access_tokens")
      .select("*, profiles!inner(email, full_name)")
      .eq("token", token)
      .eq("revoked", false)
      .single();

    if (!accessError && accessToken) {
      const isExpired = new Date(accessToken.expires_at) < new Date();

      return res.status(200).json({
        active: !isExpired,
        scope: accessToken.scope,
        client_id: accessToken.client_id,
        username: accessToken.profiles?.email,
        token_type: "access_token",
        exp: Math.floor(new Date(accessToken.expires_at).getTime() / 1000),
        iat: Math.floor(new Date(accessToken.created_at).getTime() / 1000),
        sub: accessToken.user_id,
      });
    }

    // Check if token is a refresh token
    const { data: refreshToken, error: refreshError } = await serviceClient
      .from("oauth_refresh_tokens")
      .select("*")
      .eq("token", token)
      .eq("revoked", false)
      .single();

    if (!refreshError && refreshToken) {
      const isExpired = new Date(refreshToken.expires_at) < new Date();

      return res.status(200).json({
        active: !isExpired,
        scope: refreshToken.scope,
        client_id: refreshToken.client_id,
        token_type: "refresh_token",
        exp: Math.floor(new Date(refreshToken.expires_at).getTime() / 1000),
        iat: Math.floor(new Date(refreshToken.created_at).getTime() / 1000),
        sub: refreshToken.user_id,
      });
    }

    // Token not found or invalid
    return res.status(200).json({
      active: false,
    });
  } catch (error) {
    console.error("OAuth introspect error:", error);
    return res.status(500).json({
      error: "server_error",
      error_description: "Internal server error",
    });
  }
}
