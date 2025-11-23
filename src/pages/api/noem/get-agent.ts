import type { NextApiRequest, NextApiResponse } from "next";
import { supabase } from "@/integrations/supabase/client";

interface GetAgentRequest {
  pillar_id?: string;
  pillar_slug?: string;
}

interface GetAgentResponse {
  agent_id?: string;
  agent_name?: string;
  pillar_name?: string;
  error?: string;
}

/**
 * API endpoint to get the Noem agent configuration for a specific pillar
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<GetAgentResponse>
) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { pillar_id, pillar_slug } = req.query as GetAgentRequest;

    if (!pillar_id && !pillar_slug) {
      return res.status(400).json({
        error: "Either pillar_id or pillar_slug is required"
      });
    }

    // If we have pillar_slug, first get the pillar_id
    let pillarId = pillar_id;
    if (pillar_slug && !pillarId) {
      const { data: pillar, error: pillarError } = await supabase
        .from("pillars")
        .select("id")
        .eq("slug", pillar_slug)
        .single();

      if (pillarError || !pillar) {
        return res.status(404).json({
          error: "Pillar not found"
        });
      }

      pillarId = pillar.id;
    }

    if (!pillarId) {
      return res.status(400).json({
        error: "Could not determine a valid pillar ID."
      });
    }

    // Get the Noem agent for this pillar
    const { data: agent, error: agentError } = await supabase
      .from("noem_agents")
      .select("*")
      .eq("pillar_id", pillarId)
      .eq("is_active", true)
      .single();

    if (agentError || !agent) {
      return res.status(404).json({
        error: "No active agent configured for this pillar"
      });
    }

    return res.status(200).json({
      agent_id: agent.agent_id,
      agent_name: agent.agent_name,
      pillar_name: agent.pillar_name
    });
  } catch (error) {
    console.error("[Get Agent] Unexpected error:", error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : "Internal server error"
    });
  }
}
