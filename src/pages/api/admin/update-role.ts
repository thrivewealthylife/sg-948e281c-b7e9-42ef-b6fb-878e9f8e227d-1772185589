
    import type { NextApiRequest, NextApiResponse } from "next";
    import { setSecurityHeaders, rateLimiter, requireMethod } from "@/lib/security";
    import { createClient } from "@supabase/supabase-js";
    import { timingSafeEqual } from "crypto";
    import { envMasterAdminEmail, envMasterAdminPassword } from "@/lib/env";

    type ApiResponse =
      | { ok: true; userId: string; newRole: "admin" | "user" }
      | { ok: false; error: string; code?: string };

    function safeEquals(a?: string, b?: string): boolean {
      if (!a || !b) return false;
      try {
        const bufA = Buffer.from(a);
        const bufB = Buffer.from(b);
        if (bufA.length !== bufB.length) return false;
        return timingSafeEqual(bufA, bufB);
      } catch {
        return false;
      }
    }

    export default async function handler(req: NextApiRequest, res: NextApiResponse<ApiResponse>) {
      setSecurityHeaders(res);
      if (!requireMethod(req, res, ["POST"])) return;
      if (!rateLimiter(req, res, { max: 20, windowMs: 60_000 })) return;

      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const supabaseAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;
      const MASTER_ADMIN_EMAIL = (envMasterAdminEmail() || "maf@thrivewealthylife.com").toLowerCase();
      const MASTER_ADMIN_PASSWORD = envMasterAdminPassword() || "";

      const authHeader = (req.headers.authorization as string | undefined) || "";
      if (!supabaseUrl || !supabaseAnon || !authHeader) {
        res.status(401).json({ ok: false, error: "Unauthorized", code: "unauthorized" });
        return;
      }

      const authedClient = createClient(supabaseUrl, supabaseAnon, {
        global: { headers: { Authorization: authHeader } },
      });

      const { data: userData, error: userError } = await authedClient.auth.getUser();
      if (userError || !userData?.user) {
        res.status(401).json({ ok: false, error: "Unauthorized", code: "unauthorized" });
        return;
      }

      const adminUserId = userData.user.id;

      // Verify caller is admin
      const { data: adminProfile, error: adminProfileError } = await authedClient
        .from("profiles")
        .select("role")
        .eq("id", adminUserId)
        .maybeSingle();

      if (adminProfileError) {
        res.status(500).json({ ok: false, error: "Failed to verify admin", code: "profile_check_failed" });
        return;
      }
      if (!adminProfile || (adminProfile as any).role !== "admin") {
        res.status(403).json({ ok: false, error: "Forbidden", code: "forbidden" });
        return;
      }

      const { userId, newRole, masterPassword } = (req.body || {}) as {
        userId?: string;
        newRole?: "admin" | "user";
        masterPassword?: string;
      };

      if (!userId || (newRole !== "admin" && newRole !== "user")) {
        res.status(400).json({ ok: false, error: "Missing or invalid parameters", code: "bad_request" });
        return;
      }

      if (userId === adminUserId) {
        res.status(400).json({ ok: false, error: "Cannot change your own role from the admin dashboard", code: "cannot_change_self" });
        return;
      }

      if (!serviceKey) {
        res.status(501).json({
          ok: false,
          error: "Service role key is not configured. Set SUPABASE_SERVICE_ROLE_KEY to enable role updates.",
          code: "missing_service_role_key",
        });
        return;
      }

      const adminClient = createClient(supabaseUrl, serviceKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      });

      // Fetch target profile
      const { data: targetProfile, error: targetError } = await adminClient
        .from("profiles")
        .select("id, email, role, is_super_admin")
        .eq("id", userId)
        .maybeSingle();

      if (targetError) {
        res.status(500).json({ ok: false, error: targetError.message, code: "target_profile_check_failed" });
        return;
      }
      if (!targetProfile) {
        res.status(404).json({ ok: false, error: "Target user not found", code: "not_found" });
        return;
      }

      const targetEmail = (targetProfile as any).email as string | null;
      const isMasterAdmin = (targetEmail || "").toLowerCase() === MASTER_ADMIN_EMAIL;
      const isSuperAdmin = (targetProfile as any).is_super_admin === true;

      // Require master password to change role of master admin OR super admin
      if (isMasterAdmin || isSuperAdmin) {
        if (!MASTER_ADMIN_PASSWORD || !masterPassword) {
          res.status(403).json({ ok: false, error: "Master password required", code: "master_password_required" });
          return;
        }
        if (!safeEquals(masterPassword, MASTER_ADMIN_PASSWORD)) {
          res.status(403).json({ ok: false, error: "Invalid master password", code: "invalid_master_password" });
          return;
        }
      }

      // Prevent demoting super admin to non-admin role
      if (isSuperAdmin && newRole !== "admin") {
        res.status(403).json({ 
          ok: false, 
          error: "Cannot demote super admin. Super admins must remain as admin.", 
          code: "cannot_demote_super_admin" 
        });
        return;
      }

      // Perform update
      const { error: updateError } = await adminClient
        .from("profiles")
        .update({ role: newRole })
        .eq("id", userId);

      if (updateError) {
        res.status(500).json({ ok: false, error: updateError.message, code: "update_failed" });
        return;
      }

      res.status(200).json({ ok: true, userId, newRole });
    }
 