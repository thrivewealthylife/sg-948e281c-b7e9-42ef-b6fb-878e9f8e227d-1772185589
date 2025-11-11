
import type { NextApiRequest, NextApiResponse } from "next";
import { createClient } from "@supabase/supabase-js";

interface NoemCallbackPayload {
  session_id: string;
  user_id: string;
  message: string;
  metadata?: Record<string, unknown>;
  function_name?: string;
  function_data?: Record<string, unknown>;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  // Only allow POST requests
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    // Verify the request is from Noem.AI (you can add signature verification here)
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const payload: NoemCallbackPayload = req.body;

    // Initialize Supabase client with service role for server-side operations
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    // Log the callback
    await supabase.from("noem_ai_webhook_logs").insert({
      webhook_id: "noem-callback",
      user_id: payload.user_id,
      request_payload: payload,
      response_payload: { status: "received" },
      status_code: 200,
      success: true,
      execution_time_ms: 0,
    });

    // If a function was called, execute it
    if (payload.function_name && payload.function_data) {
      await handleFunctionExecution(supabase, payload);
    }

    return res.status(200).json({ 
      status: "success",
      message: "Webhook received and processed"
    });
  } catch (error) {
    console.error("Error processing Noem callback:", error);
    return res.status(500).json({ 
      error: "Internal server error",
      message: error instanceof Error ? error.message : "Unknown error"
    });
  }
}

async function handleFunctionExecution(
  supabase: ReturnType<typeof createClient>,
  payload: NoemCallbackPayload
) {
  const { function_name, function_data, user_id } = payload;

  // Map function names to actions
  switch (function_name) {
    case "create_support_ticket":
      await createSupportTicket(supabase, user_id, function_data);
      break;
    case "log_user_goal":
      await logUserGoal(supabase, user_id, function_data);
      break;
    case "schedule_reminder":
      await scheduleReminder(supabase, user_id, function_data);
      break;
    default:
      console.warn(`Unknown function: ${function_name}`);
  }
}

async function createSupportTicket(
  supabase: ReturnType<typeof createClient>,
  userId: string,
  data: Record<string, unknown> | undefined
) {
  if (!data) return;

  // Example: Create a support ticket in your system
  await supabase.from("support_tickets").insert({
    user_id: userId,
    title: data.title,
    description: data.description,
    priority: data.priority || "medium",
    status: "open",
  });
}

async function logUserGoal(
  supabase: ReturnType<typeof createClient>,
  userId: string,
  data: Record<string, unknown> | undefined
) {
  if (!data) return;

  // Example: Log a user goal
  await supabase.from("user_goals").upsert({
    user_id: userId,
    goals: data.goals,
    updated_at: new Date().toISOString(),
  });
}

async function scheduleReminder(
  supabase: ReturnType<typeof createClient>,
  userId: string,
  data: Record<string, unknown> | undefined
) {
  if (!data) return;

  // Example: Schedule a reminder
  await supabase.from("user_reminders").insert({
    user_id: userId,
    reminder_text: data.text,
    scheduled_for: data.scheduled_time,
    is_sent: false,
  });
}
