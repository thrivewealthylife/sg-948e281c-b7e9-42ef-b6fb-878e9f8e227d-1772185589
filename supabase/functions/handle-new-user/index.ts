import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface WebhookPayload {
  type: string;
  table: string;
  record: {
    id: string;
    email: string;
    raw_user_meta_data?: {
      full_name?: string;
      avatar_url?: string;
    };
    created_at: string;
  };
  schema: string;
  old_record: null;
}

async function handler(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const ninjaPipeApiKey = Deno.env.get("NINJAPIPE_API_KEY");
    const tarventApiKey = Deno.env.get("TARVENT_API_KEY");
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const payload: WebhookPayload = await req.json();
    
    console.log("[handle-new-user] Received webhook:", payload.type);

    // Only process INSERT events on auth.users
    if (payload.type !== "INSERT" || payload.table !== "users") {
      return new Response(JSON.stringify({ 
        message: "Not a user INSERT event, skipping" 
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    const user = payload.record;
    console.log("[handle-new-user] Processing new user:", user.email);

    // STEP 1: Check if profile already exists (prevent duplicates)
    const { data: existingProfile } = await supabase
      .from("profiles")
      .select("id")
      .eq("id", user.id)
      .maybeSingle();

    if (existingProfile) {
      console.log("[handle-new-user] Profile already exists, skipping creation");
      return new Response(JSON.stringify({ 
        message: "Profile already exists" 
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    // STEP 2: Create profile record
    const fullName = user.raw_user_meta_data?.full_name || 
                     user.email?.split('@')[0] || 
                     "New User";

    const { data: newProfile, error: profileError } = await supabase
      .from("profiles")
      .insert({
        id: user.id,
        email: user.email,
        full_name: fullName,
        avatar_url: user.raw_user_meta_data?.avatar_url || null,
        plan: "free",
        role: "user",
        created_at: user.created_at
      })
      .select()
      .single();

    if (profileError) {
      console.error("[handle-new-user] Error creating profile:", profileError);
      throw new Error(`Failed to create profile: ${profileError.message}`);
    }

    console.log("[handle-new-user] Profile created successfully:", newProfile.id);

    // STEP 3: Sync to NinjaPipe CRM (non-blocking)
    if (ninjaPipeApiKey) {
      try {
        const firstName = fullName.split(" ")[0];
        const lastName = fullName.split(" ").slice(1).join(" ") || "";

        const crmResponse = await fetch("https://app.ninjapipe.com/api/v1/contacts", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${ninjaPipeApiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: user.email,
            first_name: firstName,
            last_name: lastName,
            tags: ["new_signup", "thrive_wealthy_life"],
            custom_fields: {
              user_id: user.id,
              signup_date: user.created_at,
              plan: "free"
            }
          }),
        });

        if (crmResponse.ok) {
          const crmData = await crmResponse.json();
          console.log("[handle-new-user] CRM sync successful:", crmData.id);

          // Update profile with CRM lead ID
          await supabase
            .from("profiles")
            .update({ crm_lead_id: crmData.id })
            .eq("id", user.id);
        } else {
          const errorText = await crmResponse.text();
          console.error("[handle-new-user] CRM sync failed:", errorText);
        }
      } catch (crmError) {
        console.error("[handle-new-user] CRM sync error:", crmError);
        // Don't fail the whole function if CRM sync fails
      }
    } else {
      console.log("[handle-new-user] NinjaPipe API key not configured, skipping CRM sync");
    }

    // STEP 4: Send welcome email via Tarvent (non-blocking)
    if (tarventApiKey) {
      try {
        const firstName = fullName.split(" ")[0];

        const emailResponse = await fetch("https://tarvent.com/api/v1/send", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${tarventApiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            to: user.email,
            template_id: "welcome_email",
            data: {
              first_name: firstName,
              email: user.email,
            }
          }),
        });

        if (emailResponse.ok) {
          console.log("[handle-new-user] Welcome email sent successfully");
        } else {
          const errorText = await emailResponse.text();
          console.error("[handle-new-user] Welcome email failed:", errorText);
        }
      } catch (emailError) {
        console.error("[handle-new-user] Welcome email error:", emailError);
        // Don't fail the whole function if email fails
      }
    } else {
      console.log("[handle-new-user] Tarvent API key not configured, skipping welcome email");
    }

    return new Response(JSON.stringify({
      success: true,
      message: "User profile created and integrations triggered",
      profile_id: newProfile.id,
      email: user.email
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });

  } catch (error) {
    console.error("[handle-new-user] Fatal error:", error);
    return new Response(JSON.stringify({ 
      error: error.message,
      details: "Failed to process new user registration"
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
}

serve(handler);