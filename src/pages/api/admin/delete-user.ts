
    import type { NextApiRequest, NextApiResponse } from "next";
    import { setSecurityHeaders, rateLimiter, requireMethod } from "@/lib/security";
    import { createClient } from "@supabase/supabase-js";
    import { timingSafeEqual } from "crypto";
    import { envMasterAdminEmail, envMasterAdminPassword } from "@/lib/env";

    type ApiResponse =
      | { ok: true; hardDeleted: boolean }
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
      const { data: adminProfile, error: profileError } = await authedClient
        .from("profiles")
        .select("role")
        .eq("id", adminUserId)
        .maybeSingle();

      if (profileError) {
        res.status(500).json({ ok: false, error: "Failed to verify admin", code: "profile_check_failed" });
        return;
      }

      if (!adminProfile || (adminProfile as any).role !== "admin") {
        res.status(403).json({ ok: false, error: "Forbidden", code: "forbidden" });
        return;
      }

      const { userId, masterPassword } = (req.body || {}) as { userId?: string; masterPassword?: string };
      if (!userId) {
        res.status(400).json({ ok: false, error: "Missing userId", code: "bad_request" });
        return;
      }

      // Prevent self-deletion from admin dashboard
      if (userId === adminUserId) {
        res.status(400).json({ ok: false, error: "Cannot delete your own account from admin dashboard", code: "cannot_delete_self" });
        return;
      }

      if (!serviceKey) {
        res.status(501).json({
          ok: false,
          error: "Service role key is not configured. Set SUPABASE_SERVICE_ROLE_KEY to enable user deletion.",
          code: "missing_service_role_key",
        });
        return;
      }

      const adminClient = createClient(supabaseUrl, serviceKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      });

      // Check target role and email
      const { data: targetProfile, error: targetError } = await adminClient
        .from("profiles")
        .select("role, email")
        .eq("id", userId)
        .maybeSingle();

      if (targetError) {
        res.status(500).json({ ok: false, error: targetError.message, code: "target_profile_check_failed" });
        return;
      }

      const targetRole = (targetProfile as any)?.role as string | undefined;
      const targetEmail = ((targetProfile as any)?.email as string | undefined)?.toLowerCase() || "";

      const isMasterAdmin = targetEmail === MASTER_ADMIN_EMAIL;

      // Block deleting admins by default; allow deleting master admin only with master password
      if (targetRole === "admin") {
        if (isMasterAdmin) {
          if (!MASTER_ADMIN_PASSWORD || !masterPassword) {
            res.status(403).json({ ok: false, error: "Master password required", code: "master_password_required" });
            return;
          }
          if (!safeEquals(masterPassword, MASTER_ADMIN_PASSWORD)) {
            res.status(403).json({ ok: false, error: "Invalid master password", code: "invalid_master_password" });
            return;
          }
        } else {
          res.status(403).json({ ok: false, error: "Cannot delete admin user. Revoke admin first.", code: "cannot_delete_admin" });
          return;
        }
      }

      // Best-effort: delete profile first, then auth user
      const { error: profileDeleteError } = await adminClient
        .from("profiles")
        .delete()
        .eq("id", userId);

      if (profileDeleteError && profileDeleteError.code !== "PGRST116") {
        res.status(500).json({ ok: false, error: profileDeleteError.message, code: "profile_delete_failed" });
        return;
      }

      const { error: authDeleteError } = await adminClient.auth.admin.deleteUser(userId);
      if (authDeleteError) {
        res.status(500).json({ ok: false, error: authDeleteError.message, code: "auth_delete_failed" });
        return;
      }

      res.status(200).json({ ok: true, hardDeleted: true });
    }
 