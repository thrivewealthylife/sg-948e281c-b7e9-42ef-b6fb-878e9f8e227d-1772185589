
import type { NextApiRequest, NextApiResponse } from "next";

/**
 * OAuth Authorization Endpoint (Informational)
 * 
 * In the Supabase OAuth Server implementation, the authorization flow
 * is handled client-side through the /oauth/consent page.
 * 
 * This endpoint serves as documentation and can redirect to the consent page.
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    // Extract OAuth parameters
    const {
      client_id,
      redirect_uri,
      response_type,
      scope,
      state,
      code_challenge,
      code_challenge_method,
    } = req.query;

    // Validate required parameters
    if (!client_id || !redirect_uri || !response_type) {
      return res.status(400).json({
        error: "invalid_request",
        error_description: "Missing required parameters",
      });
    }

    // Only support authorization code flow
    if (response_type !== "code") {
      return res.status(400).json({
        error: "unsupported_response_type",
        error_description: "Only 'code' response type is supported",
      });
    }

    // Build consent page URL with parameters
    const consentUrl = new URL("/oauth/consent", process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000");
    consentUrl.searchParams.set("client_id", client_id as string);
    consentUrl.searchParams.set("redirect_uri", redirect_uri as string);
    consentUrl.searchParams.set("response_type", response_type as string);
    
    if (scope) consentUrl.searchParams.set("scope", scope as string);
    if (state) consentUrl.searchParams.set("state", state as string);
    if (code_challenge) consentUrl.searchParams.set("code_challenge", code_challenge as string);
    if (code_challenge_method) consentUrl.searchParams.set("code_challenge_method", code_challenge_method as string);

    // Redirect to consent page
    return res.redirect(302, consentUrl.toString());
  } catch (error) {
    console.error("OAuth authorize error:", error);
    return res.status(500).json({
      error: "server_error",
      error_description: "Internal server error",
    });
  }
}
