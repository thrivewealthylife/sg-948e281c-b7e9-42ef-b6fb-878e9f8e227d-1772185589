/// <reference types="https://esm.sh/@supabase/functions-js/src/edge-runtime.d.ts" />
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

interface SyncUserPayload {
  userId: string;
  email: string;
  name: string;
  phone?: string;
  goals?: string[];
  focusArea?: string;
  preferences?: Record<string, unknown>;
  syncType?: 'user_registration' | 'profile_update' | 'progress_milestone';
}

async function handler(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const ninjapipeApiKey = Deno.env.get("NINJAPIPE_API_KEY");
    const ninjapipeBaseUrl = Deno.env.get("NINJAPIPE_BASE_URL") || "https://www.ninjapipe.app/api";
    const ninjapipePipelineId = Deno.env.get("NINJAPIPE_PIPELINE_ID");

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error("Missing Supabase configuration");
    }

    if (!ninjapipeApiKey) {
      console.warn("NinjaPipe not configured, skipping sync");
      return new Response(
        JSON.stringify({ ok: true, skipped: true, reason: "ninjapipe_not_configured" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const payload = await req.json() as SyncUserPayload;

    const { userId, email, name, phone, goals, focusArea, preferences, syncType = 'user_registration' } = payload;

    if (!userId || !email) {
      throw new Error("userId and email are required");
    }

    // Get current CRM lead ID from profile
    const { data: profile } = await supabase
      .from("profiles")
      .select("crm_lead_id")
      .eq("id", userId)
      .maybeSingle();

    let leadId = profile?.crm_lead_id;
    let operationType = 'update';

    // Create or update lead in NinjaPipe
    if (!leadId) {
      operationType = 'create';
      
      // Create new lead
      const createPayload = {
        email,
        name: name || email.split("@")[0],
        phone,
        tags: ["new_user", "app_registration"],
        custom_fields: {
          user_id: userId,
          goals: Array.isArray(goals) ? goals : undefined,
          focus_area: focusArea,
          preferences,
          registration_date: new Date().toISOString(),
          source: "web_app",
        },
        pipeline_id: ninjapipePipelineId || undefined,
        source: "Thrive Wealthy Life App",
      };

      const createResponse = await fetch(`${ninjapipeBaseUrl}/contacts`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${ninjapipeApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(createPayload),
      });

      if (!createResponse.ok) {
        const errorText = await createResponse.text();
        throw new Error(`NinjaPipe create failed: ${createResponse.status} - ${errorText}`);
      }

      const createData = await createResponse.json();
      leadId = createData?.id || createData?.contact_id || createData?.lead_id;

      if (leadId) {
        // Store lead ID in profile
        await supabase
          .from("profiles")
          .update({ crm_lead_id: leadId })
          .eq("id", userId);
      }

      // Log successful sync
      await supabase.from("crm_sync_log").insert({
        user_id: userId,
        sync_type: syncType,
        sync_data: {
          email,
          name,
          phone,
          goals,
          focusArea,
          preferences,
          created_lead: true,
          operation: 'create'
        },
        status: "success",
        synced_at: new Date().toISOString(),
      });

    } else {
      // Update existing lead
      const updatePayload = {
        email,
        name,
        phone,
        tags: ["engaged"],
        custom_fields: {
          goals: Array.isArray(goals) ? goals : undefined,
          focus_area: focusArea,
          preferences,
          last_update: new Date().toISOString(),
        },
      };

      // Remove undefined fields
      Object.keys(updatePayload).forEach((key) => {
        if (updatePayload[key as keyof typeof updatePayload] === undefined) {
          delete updatePayload[key as keyof typeof updatePayload];
        }
      });

      const updateResponse = await fetch(`${ninjapipeBaseUrl}/contacts/${leadId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${ninjapipeApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updatePayload),
      });

      if (!updateResponse.ok) {
        const errorText = await updateResponse.text();
        throw new Error(`NinjaPipe update failed: ${updateResponse.status} - ${errorText}`);
      }

      // Log successful sync
      await supabase.from("crm_sync_log").insert({
        user_id: userId,
        sync_type: syncType,
        sync_data: {
          goals,
          focusArea,
          preferences,
          operation: 'update'
        },
        status: "success",
        synced_at: new Date().toISOString(),
      });
    }

    return new Response(
      JSON.stringify({ 
        ok: true, 
        leadId, 
        operation: operationType,
        message: `Successfully ${operationType}d contact in NinjaPipe` 
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 }
    );

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("CRM sync error:", errorMessage);

    // Try to log the error if we have enough context
    try {
      const supabaseUrl = Deno.env.get("SUPABASE_URL");
      const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
      
      if (supabaseUrl && supabaseServiceKey) {
        const supabase = createClient(supabaseUrl, supabaseServiceKey);
        const reqClone = req.clone();
        const payload = await reqClone.json().catch(() => ({})) as Partial<SyncUserPayload>;
        
        await supabase.from("crm_sync_log").insert({
          user_id: payload.userId,
          sync_type: payload.syncType || 'user_registration',
          sync_data: payload as any,
          status: "failed",
          error_message: errorMessage,
        });
      }
    } catch (logError) {
      console.error("Failed to log error:", logError);
    }

    return new Response(
      JSON.stringify({ ok: false, error: errorMessage }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
    );
  }
}

serve(handler);
