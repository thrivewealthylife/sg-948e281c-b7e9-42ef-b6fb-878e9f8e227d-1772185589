import type { NextApiRequest, NextApiResponse } from "next";
import { supabase } from "@/integrations/supabase/client";
import { authorizationService } from "@/services/authorizationService";

/**
 * API endpoint to manage user roles
 * POST /api/admin/manage-roles
 * 
 * Admin-only endpoint to update user roles
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  // Only allow POST requests
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    // Get admin user from session
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Missing or invalid authorization header" });
    }

    const token = authHeader.replace("Bearer ", "");
    
    // Verify session with token
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      console.error("[ManageRoles] Auth error:", authError);
      return res.status(401).json({ error: "Unauthorized" });
    }

    // Get request body
    const { targetUserId, newRole, action } = req.body;

    if (!targetUserId) {
      return res.status(400).json({ error: "Missing targetUserId" });
    }

    // Handle different actions
    switch (action) {
      case "update":
        if (!newRole) {
          return res.status(400).json({ error: "Missing newRole" });
        }

        if (!authorizationService.isValidRole(newRole)) {
          return res.status(400).json({ error: "Invalid role" });
        }

        // Update user role
        const { success, error } = await authorizationService.updateUserRole(
          user.id,
          targetUserId,
          newRole
        );

        if (!success) {
          return res.status(403).json({ error: error || "Failed to update role" });
        }

        return res.status(200).json({ 
          success: true, 
          message: `Role updated to ${newRole}` 
        });

      case "get":
        // Get user info
        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("id, email, full_name, role, plan")
          .eq("id", targetUserId)
          .single();

        if (profileError || !profile) {
          return res.status(404).json({ error: "User not found" });
        }

        return res.status(200).json({ user: profile });

      case "list":
        // List all users (admin only)
        const { users, error: listError } = await authorizationService.getAllUsersWithRoles(user.id);

        if (listError) {
          return res.status(403).json({ error: listError });
        }

        return res.status(200).json({ users });

      default:
        return res.status(400).json({ error: "Invalid action" });
    }
  } catch (error) {
    console.error("[ManageRoles] Unexpected error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
}
