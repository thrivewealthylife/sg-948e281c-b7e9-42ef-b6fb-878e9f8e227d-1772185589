import type { NextApiRequest, NextApiResponse } from "next";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { Database, Json } from "@/integrations/supabase/database.types";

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
    const supabase = createClient<Database>(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    // Log the callback
    await supabase.from("noem_ai_webhook_logs").insert({
      webhook_id: null, // This is a generic callback, not tied to a specific pre-configured webhook
      user_id: payload.user_id,
      request_payload: payload as unknown as Json,
      response_payload: { status: "received" } as unknown as Json,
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
  supabase: SupabaseClient<Database>,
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
  supabase: SupabaseClient<Database>,
  userId: string,
  data: Record<string, unknown> | undefined
) {
  if (!data) return;

  const { error } = await supabase.from("support_tickets").insert({
    user_id: userId,
    title: data.title as string,
    description: data.description as string,
    priority: (data.priority as string) || "medium",
    status: "open",
  });

  if (error) {
    console.error("Error creating support ticket:", error);
  }
}

async function logUserGoal(
  supabase: SupabaseClient<Database>,
  userId: string,
  data: Record<string, unknown> | undefined
) {
  if (!data) return;

  const { error } = await supabase.from("user_goals").upsert({
    user_id: userId,
    goals: data.goals as string[],
    updated_at: new Date().toISOString(),
  }, { onConflict: "user_id" });

  if (error) {
    console.error("Error logging user goal:", error);
  }
}

async function scheduleReminder(
  supabase: SupabaseClient<Database>,
  userId: string,
  data: Record<string, unknown> | undefined
) {
  if (!data) return;

  const { error } = await supabase.from("user_reminders").insert({
    user_id: userId,
    reminder_text: data.text as string,
    scheduled_for: data.scheduled_time as string,
    is_sent: false,
  });

  if (error) {
    console.error("Error scheduling reminder:", error);
  }
}
