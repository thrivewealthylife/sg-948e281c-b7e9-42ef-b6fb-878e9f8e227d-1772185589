
    import type { NextApiRequest, NextApiResponse } from "next";
    import { setSecurityHeaders, rateLimiter, requireMethod } from "@/lib/security";
    import { createClient } from "@supabase/supabase-js";
    import { envMasterAdminEmail, envMasterAdminPassword } from "@/lib/env";
    import { isUserAdmin, isHardcodedAdmin } from "@/lib/admin-whitelist";
    import { superAdminBypass } from "@/lib/super-admin";

    type HealthOk = {
      ok: true;
      env: {
        supabaseUrlPresent: boolean;
        anonKeyPresent: boolean;
        serviceKeyPresent: boolean;
        masterAdminEmail: string;
        masterPasswordSet: boolean;
      };
      caller: {
        userId: string;
        email: string | null;
        isAdmin: boolean;
        isSuperAdmin: boolean;
        isHardcodedAdmin: boolean;
        profileRole: string | null;
      };
      checks: {
        authHeaderPresent: boolean;
        canUseAdminClient: boolean;
        profilesCount: number | null;
      };
    };

    type HealthErr = {
      ok: false;
      error: string;
      code?: string;
      details?: Record<string, unknown>;
    };

    export default async function handler(req: NextApiRequest, res: NextApiResponse<HealthOk | HealthErr>) {
      setSecurityHeaders(res);
      if (!requireMethod(req, res, ["GET"])) return;
      if (!rateLimiter(req, res, { max: 15, windowMs: 60_000 })) return;

      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
      const supabaseAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
      const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY || "";
      const MASTER_ADMIN_EMAIL = (envMasterAdminEmail() || "maf@thrivewealthylife.com").toLowerCase();
      const MASTER_ADMIN_PASSWORD = envMasterAdminPassword() || "";

      const authHeader = (req.headers.authorization as string | undefined) || "";
      const authHeaderPresent = !!authHeader;

      if (!supabaseUrl || !supabaseAnon) {
        res.status(500).json({
          ok: false,
          error: "Supabase public configuration missing",
          code: "supabase_public_config_missing",
          details: { supabaseUrlPresent: !!supabaseUrl, anonKeyPresent: !!supabaseAnon }
        });
        return;
      }

      if (!authHeaderPresent) {
        res.status(401).json({
          ok: false,
          error: "Unauthorized: missing Authorization header",
          code: "unauthorized"
        });
        return;
      }

      try {
        const authedClient = createClient(supabaseUrl, supabaseAnon, {
          global: { headers: { Authorization: authHeader } },
        });

        const { data: userData, error: userError } = await authedClient.auth.getUser();
        if (userError || !userData?.user) {
          res.status(401).json({ ok: false, error: "Unauthorized: invalid or expired token", code: "unauthorized" });
          return;
        }

        const userId = userData.user.id;
        const email = userData.user.email ?? null;

        const { data: adminProfile, error: profileError } = await authedClient
          .from("profiles")
          .select("role, email")
          .eq("id", userId)
          .maybeSingle();

        if (profileError) {
          res.status(500).json({ ok: false, error: "Failed to load caller profile", code: "profile_check_failed" });
          return;
        }

        // Use centralized admin logic
        const profileEmail = adminProfile?.email ?? email;
        const profileRole = adminProfile?.role ?? null;
        
        const isSuperAdmin = superAdminBypass(profileEmail);
        const isHardcodedAdminUser = isHardcodedAdmin(profileEmail);
        const isAdmin = isUserAdmin(profileEmail, profileRole);

        console.log("[Health API] Admin check:", {
          email: profileEmail,
          role: profileRole,
          isSuperAdmin,
          isHardcodedAdmin: isHardcodedAdminUser,
          isAdmin
        });

        // Admin client check (non-destructive)
        let canUseAdminClient = false;
        let profilesCount: number | null = null;

        if (serviceKey) {
          try {
            const adminClient = createClient(supabaseUrl, serviceKey, {
              auth: { autoRefreshToken: false, persistSession: false },
            });
            const { count, error: headErr } = await adminClient
              .from("profiles")
              .select("*", { count: "exact", head: true });

            if (!headErr) {
              canUseAdminClient = true;
              profilesCount = typeof count === "number" ? count : null;
            }
          } catch {
            canUseAdminClient = false;
            profilesCount = null;
          }
        }

        res.status(200).json({
          ok: true,
          env: {
            supabaseUrlPresent: !!supabaseUrl,
            anonKeyPresent: !!supabaseAnon,
            serviceKeyPresent: !!serviceKey,
            masterAdminEmail: MASTER_ADMIN_EMAIL,
            masterPasswordSet: !!MASTER_ADMIN_PASSWORD
          },
          caller: {
            userId,
            email: profileEmail,
            isAdmin,
            isSuperAdmin,
            isHardcodedAdmin: isHardcodedAdminUser,
            profileRole
          },
          checks: {
            authHeaderPresent,
            canUseAdminClient,
            profilesCount
          }
        });
      } catch (e: any) {
        res.status(500).json({
          ok: false,
          error: "Unexpected server error",
          code: "unexpected",
          details: { message: e?.message || "unknown" }
        });
      }
    }
