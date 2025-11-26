
import type { NextApiRequest, NextApiResponse } from "next";
import { supabase } from "@/integrations/supabase/client";
import { createClient } from "@supabase/supabase-js";
import crypto from "crypto";

// Server-side Supabase client with service role for OAuth operations
const getServiceClient = () => {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  
  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error("Missing Supabase configuration for OAuth");
  }
  
  return createClient(supabaseUrl, supabaseServiceKey);
};

interface TokenRequest {
  grant_type: string;
  code?: string;
  redirect_uri?: string;
  client_id?: string;
  client_secret?: string;
  code_verifier?: string;
  refresh_token?: string;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const {
      grant_type,
      code,
      redirect_uri,
      client_id,
      client_secret,
      code_verifier,
      refresh_token,
    }: TokenRequest = req.body;

    // Validate grant type
    if (!grant_type) {
      return res.status(400).json({
        error: "invalid_request",
        error_description: "Missing grant_type parameter",
      });
    }

    const serviceClient = getServiceClient();

    // Handle authorization code grant
    if (grant_type === "authorization_code") {
      if (!code || !client_id || !redirect_uri) {
        return res.status(400).json({
          error: "invalid_request",
          error_description: "Missing required parameters for authorization_code grant",
        });
      }

      // Fetch and validate authorization code
      const { data: authCode, error: fetchError } = await serviceClient
        .from("oauth_authorization_codes")
        .select("*")
        .eq("code", code)
        .eq("client_id", client_id)
        .eq("used", false)
        .single();

      if (fetchError || !authCode) {
        return res.status(400).json({
          error: "invalid_grant",
          error_description: "Invalid or expired authorization code",
        });
      }

      // Check expiration
      if (new Date(authCode.expires_at) < new Date()) {
        return res.status(400).json({
          error: "invalid_grant",
          error_description: "Authorization code has expired",
        });
      }

      // Validate redirect URI
      if (authCode.redirect_uri !== redirect_uri) {
        return res.status(400).json({
          error: "invalid_grant",
          error_description: "Redirect URI mismatch",
        });
      }

      // Verify PKCE if code_challenge was provided
      if (authCode.code_challenge) {
        if (!code_verifier) {
          return res.status(400).json({
            error: "invalid_request",
            error_description: "Code verifier required for PKCE flow",
          });
        }

        const isValid = verifyPKCE(
          code_verifier,
          authCode.code_challenge,
          authCode.code_challenge_method
        );

        if (!isValid) {
          return res.status(400).json({
            error: "invalid_grant",
            error_description: "Invalid code verifier",
          });
        }
      }

      // Verify client credentials if provided
      if (client_secret) {
        const { data: client, error: clientError } = await serviceClient
          .from("oauth_clients")
          .select("client_secret")
          .eq("client_id", client_id)
          .single();

        if (clientError || !client || client.client_secret !== client_secret) {
          return res.status(401).json({
            error: "invalid_client",
            error_description: "Invalid client credentials",
          });
        }
      }

      // Mark authorization code as used
      await serviceClient
        .from("oauth_authorization_codes")
        .update({ used: true })
        .eq("code", code);

      // Generate access token and refresh token
      const accessToken = generateToken();
      const newRefreshToken = generateToken();
      const expiresIn = 3600; // 1 hour

      // Store access token
      await serviceClient.from("oauth_access_tokens").insert({
        token: accessToken,
        user_id: authCode.user_id,
        client_id: client_id,
        scope: authCode.scope,
        expires_at: new Date(Date.now() + expiresIn * 1000).toISOString(),
      });

      // Store refresh token
      await serviceClient.from("oauth_refresh_tokens").insert({
        token: newRefreshToken,
        user_id: authCode.user_id,
        client_id: client_id,
        scope: authCode.scope,
        expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days
      });

      return res.status(200).json({
        access_token: accessToken,
        token_type: "Bearer",
        expires_in: expiresIn,
        refresh_token: newRefreshToken,
        scope: authCode.scope,
      });
    }

    // Handle refresh token grant
    if (grant_type === "refresh_token") {
      if (!refresh_token || !client_id) {
        return res.status(400).json({
          error: "invalid_request",
          error_description: "Missing required parameters for refresh_token grant",
        });
      }

      // Fetch and validate refresh token
      const { data: storedRefreshToken, error: fetchError } = await serviceClient
        .from("oauth_refresh_tokens")
        .select("*")
        .eq("token", refresh_token)
        .eq("client_id", client_id)
        .eq("revoked", false)
        .single();

      if (fetchError || !storedRefreshToken) {
        return res.status(400).json({
          error: "invalid_grant",
          error_description: "Invalid refresh token",
        });
      }

      // Check expiration
      if (new Date(storedRefreshToken.expires_at) < new Date()) {
        return res.status(400).json({
          error: "invalid_grant",
          error_description: "Refresh token has expired",
        });
      }

      // Generate new access token
      const newAccessToken = generateToken();
      const expiresIn = 3600; // 1 hour

      // Store new access token
      await serviceClient.from("oauth_access_tokens").insert({
        token: newAccessToken,
        user_id: storedRefreshToken.user_id,
        client_id: client_id,
        scope: storedRefreshToken.scope,
        expires_at: new Date(Date.now() + expiresIn * 1000).toISOString(),
      });

      return res.status(200).json({
        access_token: newAccessToken,
        token_type: "Bearer",
        expires_in: expiresIn,
        scope: storedRefreshToken.scope,
      });
    }

    return res.status(400).json({
      error: "unsupported_grant_type",
      error_description: `Grant type '${grant_type}' is not supported`,
    });
  } catch (error) {
    console.error("OAuth token error:", error);
    return res.status(500).json({
      error: "server_error",
      error_description: "Internal server error processing token request",
    });
  }
}

function generateToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

function verifyPKCE(
  verifier: string,
  challenge: string,
  method: string
): boolean {
  if (method === "S256") {
    const hash = crypto.createHash("sha256").update(verifier).digest("base64");
    const base64url = hash
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=/g, "");
    return base64url === challenge;
  }

  if (method === "plain") {
    return verifier === challenge;
  }

  return false;
}
