
import type { NextApiRequest, NextApiResponse } from "next";
import { supabase } from "@/integrations/supabase/client";
import fs from "fs";
import path from "path";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    // Verify admin authentication
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const token = authHeader.split(" ")[1];
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    // Check if user is admin
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "admin" && user.email !== process.env.NEXT_PUBLIC_MASTER_ADMIN_EMAIL) {
      return res.status(403).json({ error: "Forbidden - Admin access required" });
    }

    const { key, value } = req.body;

    if (!key || value === undefined) {
      return res.status(400).json({ error: "Key and value are required" });
    }

    // Validate allowed keys (security measure)
    const allowedKeys = [
      "NEXT_PUBLIC_OPENAI_API_KEY",
      "OPENAI_API_KEY",
      "NEXT_PUBLIC_NOEM_AI_API_KEY",
      "NOEM_API_KEY",
      "NEXT_PUBLIC_NOEM_AI_AGENT_ID",
      "NEXT_PUBLIC_AI_PROVIDER",
      "NEXT_PUBLIC_OPENAI_MODEL",
      "NOEM_WEBHOOK_SECRET"
    ];

    if (!allowedKeys.includes(key)) {
      return res.status(400).json({ error: "Invalid key" });
    }

    // Read current .env.local file
    const envPath = path.join(process.cwd(), ".env.local");
    let envContent = "";

    try {
      envContent = fs.readFileSync(envPath, "utf-8");
    } catch (error) {
      return res.status(500).json({ error: "Failed to read .env.local file" });
    }

    // Update or add the key-value pair
    const lines = envContent.split("\n");
    let keyFound = false;
    const updatedLines = lines.map((line) => {
      if (line.startsWith(`${key}=`)) {
        keyFound = true;
        return `${key}=${value}`;
      }
      return line;
    });

    // If key wasn't found, add it
    if (!keyFound) {
      updatedLines.push(`${key}=${value}`);
    }

    // Write back to file
    try {
      fs.writeFileSync(envPath, updatedLines.join("\n"));
    } catch (error) {
      return res.status(500).json({ error: "Failed to write to .env.local file" });
    }

    return res.status(200).json({
      success: true,
      message: "Environment variable updated successfully. Please restart the server for changes to take effect."
    });
  } catch (error) {
    console.error("Error updating environment variable:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
}
