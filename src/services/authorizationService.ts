import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { 
  isUserAdmin, 
  adminBypassAllChecks, 
  isHardcodedAdmin 
} from "@/lib/admin-whitelist";
import { 
  superAdminBypass,
  checkSuperAdminPermission,
  checkSuperAdminSubscription 
} from "@/lib/super-admin";

type UserRole = "user" | "premium" | "admin" | "owner" | "superadmin";
type UserPlan = "free" | "premium" | "lifetime";

export interface RolePermissions {
  canAccessAdmin: boolean;
  canManageUsers: boolean;
  canManageRoles: boolean;
  canManageContent: boolean;
  canViewAnalytics: boolean;
  canAccessPremiumFeatures: boolean;
}

// Allow string | null | undefined for maximum compatibility with DB types and callers
export function isAdminRole(role: string | null | undefined): boolean {
  if (!role) return false;
  const normalizedRole = role.toLowerCase().trim();
  return ["admin", "owner", "superadmin"].includes(normalizedRole);
}

export function hasFullAccess(role: string | null | undefined, plan: string | null | undefined): boolean {
  // Admin roles always have full access
  if (isAdminRole(role)) return true;
  
  // Lifetime plan has full access
  if (plan === "lifetime") return true;
  
  return false;
}

interface AuthorizationService {
  getRoleLevel(role: string): number;
  hasRoleLevel(userRole: string, requiredRole: string): boolean;
  getRolePermissions(role?: string | null, plan?: string | null): RolePermissions;
  validatePermission(
    userId: string,
    permission: keyof RolePermissions
  ): Promise<{ allowed: boolean; error?: string }>;
  updateUserRole(
    adminUserId: string,
    targetUserId: string,
    newRole: UserRole
  ): Promise<{ success: boolean; error?: string }>;
  getAllUsersWithRoles(
    adminUserId: string
  ): Promise<{
    users: Array<{
      id: string;
      email: string | null;
      full_name: string | null;
      role: string | null;
      plan: string | null;
      created_at: string | null;
    }> | null;
    error?: string;
  }>;
  getDefaultRole(): UserRole;
  isValidRole(role: string): role is UserRole;
  hasPlanAccess(userId: string, requiredPlan: string): Promise<boolean>;
}

/**
 * Authorization Service
 * Centralized role and permission management
 */
export const authorizationService: AuthorizationService = {
  /**
   * Get role hierarchy level (higher = more permissions)
   */
  getRoleLevel(role: string): number {
    const levels: Record<string, number> = {
      user: 1,
      premium: 2,
      admin: 3,
      owner: 4,
      superadmin: 5,
    };
    
    const normalizedRole = (role || "user").toLowerCase().trim();
    return levels[normalizedRole] || 0;
  },

  /**
   * Check if user has required role level
   */
  hasRoleLevel(userRole: string, requiredRole: string): boolean {
    const userLevel = this.getRoleLevel(userRole);
    const requiredLevel = this.getRoleLevel(requiredRole);
    return userLevel >= requiredLevel;
  },

  /**
   * Get permissions for a role
   * CRITICAL: Admin users (from whitelist) automatically get ALL permissions
   */
  getRolePermissions(role?: string | null, plan?: string | null): RolePermissions {
    // ADMIN WHITELIST CHECK - bypasses all permission restrictions
    if (isAdminRole(role)) {
      return {
        canAccessAdmin: true,
        canManageUsers: true,
        canManageRoles: true,
        canManageContent: true,
        canViewAnalytics: true,
        canAccessPremiumFeatures: true,
      };
    }
    
    const normalizedPlan = (plan || "free").toLowerCase().trim();
    const isPremiumPlan = ["premium", "lifetime"].includes(normalizedPlan);
    
    return {
      canAccessAdmin: false,
      canManageUsers: false,
      canManageRoles: false,
      canManageContent: false,
      canViewAnalytics: false,
      canAccessPremiumFeatures: isPremiumPlan,
    };
  },

  /**
   * Validate user has required permissions
   * CRITICAL: Admin users from whitelist automatically pass all permission checks
   */
  async validatePermission(
    userId: string,
    permission: keyof RolePermissions
  ): Promise<{ allowed: boolean; error?: string }> {
    try {
      const { data: profile, error } = await supabase
        .from("profiles")
        .select("role, plan, email")
        .eq("id", userId)
        .single();

      if (error || !profile) {
        return { allowed: false, error: "Profile not found" };
      }

      // CRITICAL: Admin whitelist bypass - admins get ALL permissions
      if (adminBypassAllChecks(profile.email, profile.role)) {
        console.log("[Authorization] 🚀 ADMIN BYPASS - Permission granted via whitelist");
        return { allowed: true };
      }

      const permissions = this.getRolePermissions(profile.role, profile.plan);
      
      if (!permissions[permission]) {
        return { 
          allowed: false, 
          error: `Permission denied: ${permission} requires higher role` 
        };
      }

      return { allowed: true };
    } catch (error) {
      console.error("[Authorization] Permission validation error:", error);
      return { allowed: false, error: "Permission validation failed" };
    }
  },

  /**
   * Update user role (admin only)
   */
  async updateUserRole(
    adminUserId: string,
    targetUserId: string,
    newRole: UserRole
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Verify admin has permission to update roles
      const { allowed, error: permError } = await this.validatePermission(
        adminUserId,
        "canManageRoles"
      );

      if (!allowed) {
        return { success: false, error: permError || "Permission denied" };
      }

      // Update target user's role
      const { error: updateError } = await supabase
        .from("profiles")
        .update({ role: newRole })
        .eq("id", targetUserId);

      if (updateError) {
        console.error("[Authorization] Role update error:", updateError);
        return { success: false, error: "Failed to update role" };
      }

      return { success: true };
    } catch (error) {
      console.error("[Authorization] Update role error:", error);
      return { success: false, error: "Role update failed" };
    }
  },

  /**
   * Get all users with roles (admin only)
   */
  async getAllUsersWithRoles(adminUserId: string): Promise<{
    users: Array<{
      id: string;
      email: string | null;
      full_name: string | null;
      role: string | null;
      plan: string | null;
      created_at: string | null;
    }> | null;
    error?: string;
  }> {
    try {
      // Verify admin permission
      const { allowed } = await this.validatePermission(
        adminUserId,
        "canManageUsers"
      );

      if (!allowed) {
        return { users: null, error: "Permission denied" };
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("id, email, full_name, role, plan, created_at")
        .order("created_at", { ascending: false });

      if (error) {
        console.error("[Authorization] Fetch users error:", error);
        return { users: null, error: "Failed to fetch users" };
      }

      const users = data.map(user => ({
        id: user.id,
        email: user.email || null,
        full_name: user.full_name || null,
        role: user.role || null,
        plan: user.plan || null,
        created_at: user.created_at || null,
      }));

      return { users };
    } catch (error) {
      console.error("[Authorization] Get users error:", error);
      return { users: null, error: "Failed to retrieve users" };
    }
  },

  /**
   * Default role for new users
   */
  getDefaultRole(): UserRole {
    return "user";
  },

  /**
   * Validate role string
   */
  isValidRole(role: string): role is UserRole {
    const validRoles: UserRole[] = ["user", "premium", "admin", "owner", "superadmin"];
    return validRoles.includes(role as UserRole);
  },

  /**
   * Check if user has access to a specific plan tier
   * CRITICAL: Super admins and whitelisted admins bypass all plan checks
   */
  async hasPlanAccess(userId: string, requiredPlan: string): Promise<boolean> {
    try {
      // 🚀 SUPER ADMIN BYPASS: Get user for email check
      const { data: authData } = await supabase.auth.getUser();
      if (authData?.user?.email && checkSuperAdminSubscription(authData.user.email)) {
        return true;
      }
      
      // If no plan required, grant access
      if (!requiredPlan) return true;

      // Fetch profile to check admin status and plan
      const { data: profile, error } = await supabase
        .from("profiles")
        .select("role, plan, email")
        .eq("id", userId)
        .single();

      if (error || !profile) {
        console.warn("[Authorization] Plan access check failed: Profile not found for user:", userId);
        return false;
      }
      
      // Whitelisted admin bypass logic
      if (adminBypassAllChecks(profile.email, profile.role)) {
        console.log(`[AuthorizationService] Admin user - plan access '${requiredPlan}' granted via whitelist`);
        return true;
      }
      
      const currentPlan = profile.plan || "free";
      const planHierarchy: Record<string, number> = {
        free: 0,
        premium: 1,
        lifetime: 2
      };

      const userPlanLevel = planHierarchy[currentPlan.toLowerCase()] ?? 0;
      const requiredPlanLevel = planHierarchy[requiredPlan.toLowerCase()] ?? 0;

      return userPlanLevel >= requiredPlanLevel;
    } catch (error) {
      console.error("[Authorization] Plan access error:", error);
      return false;
    }
  },
};
