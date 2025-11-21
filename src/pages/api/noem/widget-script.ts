
import type { NextApiRequest, NextApiResponse } from "next";
import { supabase } from "@/integrations/supabase/client";

/**
 * API endpoint to serve Noem widget script configuration
 * This endpoint returns the Noem widget script as JavaScript that can be injected
 * into the page head for server-side rendering or client-side injection.
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  // Only allow GET requests
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    // Fetch Noem widget configuration from database
    const { data, error } = await supabase
      .from("site_settings")
      .select("*")
      .eq("key", "noem_widget_config")
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error("[Noem API] Error fetching config:", error);
      return res.status(500).json({ error: "Failed to fetch widget configuration" });
    }

    // If no config found or widget is disabled, return empty script
    if (!data?.value) {
      return res
        .status(200)
        .setHeader("Content-Type", "application/javascript")
        .send("// Noem widget not configured");
    }

    const config = typeof data.value === "string" ? JSON.parse(data.value) : data.value;

    // If widget is disabled, return empty script
    if (!config.enabled || !config.snippet) {
      return res
        .status(200)
        .setHeader("Content-Type", "application/javascript")
        .send("// Noem widget disabled");
    }

    // Return the snippet as JavaScript
    // Set appropriate headers for caching
    res.setHeader("Content-Type", "application/javascript");
    res.setHeader("Cache-Control", "public, max-age=300, s-maxage=600"); // Cache for 5 minutes (client) / 10 minutes (CDN)
    
    return res.status(200).send(config.snippet);
  } catch (error) {
    console.error("[Noem API] Unexpected error:", error);
    return res
      .status(500)
      .setHeader("Content-Type", "application/javascript")
      .send("// Error loading Noem widget");
  }
}
