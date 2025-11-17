import type { NextApiRequest, NextApiResponse } from "next";
import { supabase } from "@/integrations/supabase/client";

function verifyBearer(req: NextApiRequest): { ok: boolean; message?: string } {
  const required = process.env.TWL_API_TOKEN;
  if (!required) {
    console.warn("[Noem API] TWL_API_TOKEN not set – allowing request without auth");
    return { ok: true };
  }
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith("Bearer ")) {
    return { ok: false, message: "Missing or invalid Authorization header" };
  }
  const token = auth.slice("Bearer ".length).trim();
  if (token !== required) {
    return { ok: false, message: "Invalid bearer token" };
  }
  return { ok: true };
}

/**
 * API Endpoint: POST Instruction from Noem Agent
 * 
 * Purpose: Allows Noem agent to send suggestions/instructions to TWL app
 * 
 * TWL app is the MASTER - it decides whether to accept or reject instructions
 * 
 * Supported instruction types:
 * - suggest_meditation: Suggest a meditation by ID or category
 * - suggest_affirmation: Suggest an affirmation
 * - suggest_practice: Suggest a wellness practice
 * - update_preference: Update user preferences
 * - celebrate_milestone: Celebrate user achievement
 * - encourage_user: Send encouragement message
 */

interface NoemInstruction {
  instruction_type: string;
  user_id: string;
  payload: any;
  reason?: string;
  metadata?: any;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const auth = verifyBearer(req);
  if (!auth.ok) {
    return res.status(401).json({ error: "Unauthorized", message: auth.message });
  }

  try {
    const instruction = req.body as NoemInstruction;

    if (!instruction.instruction_type || !instruction.user_id) {
      return res.status(400).json({
        error: "Invalid instruction format",
        message: "instruction_type and user_id are required"
      });
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id, full_name")
      .eq("id", instruction.user_id)
      .single();

    if (profileError || !profile) {
      return res.status(404).json({ error: "User not found" });
    }

    let result: any = null;
    let accepted = false;

    switch (instruction.instruction_type) {
      case "suggest_meditation":
        result = await handleSuggestMeditation(instruction);
        accepted = true;
        break;
      case "suggest_affirmation":
        result = await handleSuggestAffirmation(instruction);
        accepted = true;
        break;
      case "suggest_practice":
        result = await handleSuggestPractice(instruction);
        accepted = true;
        break;
      case "update_preference":
        result = await handleUpdatePreference(instruction);
        accepted = true;
        break;
      case "celebrate_milestone":
        result = await handleCelebrateMilestone(instruction);
        accepted = true;
        break;
      case "encourage_user":
        result = await handleEncourageUser(instruction);
        accepted = true;
        break;
      default:
        return res.status(400).json({
          error: "Unknown instruction type",
          message: `Instruction type '${instruction.instruction_type}' is not supported`
        });
    }

    await supabase.from("noem_instructions_log").insert({
      user_id: instruction.user_id,
      instruction_type: instruction.instruction_type,
      payload: instruction.payload,
      reason: instruction.reason,
      accepted,
      result,
      created_at: new Date().toISOString()
    });

    return res.status(200).json({
      success: true,
      accepted,
      instruction_type: instruction.instruction_type,
      result,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error("[Noem API] Error processing instruction:", error);
    return res.status(500).json({
      error: "Internal server error",
      message: error instanceof Error ? error.message : "Unknown error"
    });
  }
}

/**
 * Handle meditation suggestion from Noem
 */
async function handleSuggestMeditation(instruction: NoemInstruction) {
  const { meditation_id, category, duration } = instruction.payload;

  // TWL app validates the suggestion
  if (meditation_id) {
    // Verify meditation exists
    const { data: meditation } = await supabase
      .from("meditation_library")
      .select("*")
      .eq("id", meditation_id)
      .single();

    if (!meditation) {
      return { error: "Meditation not found", accepted: false };
    }

    return { meditation, accepted: true };
  }

  // If no ID, search by category/duration
  if (category) {
    const query = supabase
      .from("meditation_library")
      .select("*")
      .eq("category", category);

    if (duration) {
      query.eq("duration", duration);
    }

    const { data: meditations } = await query.limit(1);

    if (!meditations || meditations.length === 0) {
      return { error: "No matching meditation found", accepted: false };
    }

    return { meditation: meditations[0], accepted: true };
  }

  return { error: "Invalid meditation suggestion", accepted: false };
}

/**
 * Handle affirmation suggestion from Noem
 */
async function handleSuggestAffirmation(instruction: NoemInstruction) {
  const { affirmation_id, category } = instruction.payload;

  if (affirmation_id) {
    const { data: affirmation } = await supabase
      .from("affirmation_library")
      .select("*")
      .eq("id", affirmation_id)
      .single();

    if (!affirmation) {
      return { error: "Affirmation not found", accepted: false };
    }

    return { affirmation, accepted: true };
  }

  if (category) {
    const { data: affirmations } = await supabase
      .from("affirmation_library")
      .select("*")
      .eq("category", category)
      .limit(1);

    if (!affirmations || affirmations.length === 0) {
      return { error: "No matching affirmation found", accepted: false };
    }

    return { affirmation: affirmations[0], accepted: true };
  }

  return { error: "Invalid affirmation suggestion", accepted: false };
}

/**
 * Handle practice suggestion from Noem
 */
async function handleSuggestPractice(instruction: NoemInstruction) {
  const { practice_type, content } = instruction.payload;

  // TWL app can accept custom practice suggestions
  return {
    practice_type,
    content,
    accepted: true,
    message: "Practice suggestion received"
  };
}

/**
 * Handle preference update from Noem
 */
async function handleUpdatePreference(instruction: NoemInstruction) {
  const { preference_key, preference_value } = instruction.payload;

  // TWL app validates and applies preference changes
  const allowedPreferences = [
    "favorite_categories",
    "preferred_meditation_duration",
    "preferred_time_of_day"
  ];

  if (!allowedPreferences.includes(preference_key)) {
    return { error: "Invalid preference key", accepted: false };
  }

  // Refactored: Fetch, update, and then set the metadata to avoid using supabase.raw()
  const { data: profile, error: fetchError } = await supabase
    .from("profiles")
    .select("metadata")
    .eq("id", instruction.user_id)
    .single();

  if (fetchError) {
    console.error("Failed to fetch profile for preference update:", fetchError);
    return { error: "Failed to fetch profile", accepted: false };
  }
  
  const currentMetadata = (profile?.metadata as any) || {};
  const currentPreferences = currentMetadata.preferences || {};

  const newPreferences = {
    ...currentPreferences,
    [preference_key]: preference_value,
  };

  const newMetadata = {
    ...currentMetadata,
    preferences: newPreferences,
  };

  // Update user metadata
  const { error } = await supabase
    .from("profiles")
    .update({ metadata: newMetadata })
    .eq("id", instruction.user_id);

  if (error) {
    console.error("Failed to update preference:", error);
    return { error: "Failed to update preference", accepted: false };
  }

  return { updated: true, accepted: true };
}

/**
 * Handle milestone celebration from Noem
 */
async function handleCelebrateMilestone(instruction: NoemInstruction) {
  const { milestone_type, message } = instruction.payload;

  // Log the celebration
  return {
    milestone_type,
    message,
    celebrated: true,
    accepted: true
  };
}

/**
 * Handle encouragement message from Noem
 */
async function handleEncourageUser(instruction: NoemInstruction) {
  const { message, context } = instruction.payload;

  // TWL app can display this in UI or send as notification
  return {
    message,
    context,
    delivered: true,
    accepted: true
  };
}
