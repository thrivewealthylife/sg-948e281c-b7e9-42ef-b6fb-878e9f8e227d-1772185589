/**
 * ADMIN WHITELIST SYSTEM - NUCLEAR OPTION
 * 
 * This is a hardcoded admin whitelist that bypasses ALL checks.
 * Owner/builder should NEVER be locked out of their own application.
 * 
 * FEATURES:
 * - Hardcoded admin emails (cannot be overridden by database)
 * - Environment variable override (NEXT_PUBLIC_MASTER_ADMIN_EMAIL)
 * - Instant admin detection (no database queries required)
 * - Auto-repair function (fixes corrupted profiles)
 * - Fail-open for admins (if checks fail, admins get access anyway)
 */

// CRITICAL: Hardcoded admin emails (NEVER REMOVE)
const HARDCODED_ADMINS = [
  "maf@thrivewealthylife.com",
  "maf@app.thrivewealthylife.com",
] as const;

/**
 * Check if email is a hardcoded admin (instant, no database check)
 */
export function isHardcodedAdmin(email: string | null | undefined): boolean {
  if (!email) return false;
  
  const normalizedEmail = email.toLowerCase().trim();
  
  // Check hardcoded list
  if (HARDCODED_ADMINS.some(admin => admin.toLowerCase() === normalizedEmail)) {
    console.log("[AdminWhitelist] ✅ HARDCODED ADMIN DETECTED:", normalizedEmail);
    return true;
  }
  
  // Check environment variable
  const envAdmin = process.env.NEXT_PUBLIC_MASTER_ADMIN_EMAIL;
  if (envAdmin && envAdmin.toLowerCase().trim() === normalizedEmail) {
    console.log("[AdminWhitelist] ✅ ENV ADMIN DETECTED:", normalizedEmail);
    return true;
  }
  
  return false;
}

/**
 * Check if user ID belongs to an admin (requires profile check)
 */
export function isAdminUserId(userId: string | null | undefined): boolean {
  // This is a placeholder - actual check happens in isUserAdmin()
  // Kept for backward compatibility
  return false;
}

/**
 * Check if role string indicates admin access
 */
export function isAdminRole(role: string | null | undefined): boolean {
  if (!role) return false;
  
  const normalizedRole = role.toLowerCase().trim();
  const adminRoles = ["admin", "owner", "superadmin"];
  
  return adminRoles.includes(normalizedRole);
}

/**
 * COMPREHENSIVE ADMIN CHECK - Checks email, role, and hardcoded list
 * This is the PRIMARY admin detection function
 */
export function isUserAdmin(
  email: string | null | undefined,
  role: string | null | undefined
): boolean {
  // Layer 1: Hardcoded admin whitelist (highest priority)
  if (isHardcodedAdmin(email)) {
    console.log("[AdminWhitelist] ✅ Admin access granted via HARDCODED WHITELIST");
    return true;
  }
  
  // Layer 2: Database role check
  if (isAdminRole(role)) {
    console.log("[AdminWhitelist] ✅ Admin access granted via DATABASE ROLE");
    return true;
  }
  
  console.log("[AdminWhitelist] ❌ Not an admin:", { email, role });
  return false;
}

/**
 * Get admin role override (for profile auto-repair)
 * Returns the role that should be set for this user
 */
export function getAdminRoleOverride(email: string | null | undefined): string | null {
  if (isHardcodedAdmin(email)) {
    return "owner"; // Hardcoded admins always get "owner" role
  }
  return null;
}

/**
 * Get admin plan override (for profile auto-repair)
 * Returns the plan that should be set for this user
 */
export function getAdminPlanOverride(email: string | null | undefined): string | null {
  if (isHardcodedAdmin(email)) {
    return "lifetime"; // Hardcoded admins always get "lifetime" plan
  }
  return null;
}

/**
 * Check if admin needs profile repair
 */
export function adminNeedsRepair(
  email: string | null | undefined,
  role: string | null | undefined,
  plan: string | null | undefined
): boolean {
  if (!isHardcodedAdmin(email)) return false;
  
  // Admin should have owner role and lifetime plan
  const needsRoleRepair = role !== "owner";
  const needsPlanRepair = plan !== "lifetime";
  
  if (needsRoleRepair || needsPlanRepair) {
    console.log("[AdminWhitelist] 🔧 ADMIN NEEDS REPAIR:", {
      email,
      currentRole: role,
      expectedRole: "owner",
      currentPlan: plan,
      expectedPlan: "lifetime"
    });
    return true;
  }
  
  return false;
}

/**
 * ADMIN BYPASS - Skip all checks for admins
 * Use this in authorization checks to bypass subscriptions, quotas, etc.
 */
export function adminBypassAllChecks(
  email: string | null | undefined,
  role: string | null | undefined
): boolean {
  const isAdmin = isUserAdmin(email, role);
  
  if (isAdmin) {
    console.log("[AdminWhitelist] 🚀 ADMIN BYPASS - Skipping all authorization checks");
  }
  
  return isAdmin;
}

/**
 * Export convenience function for checking current user
 */
export function checkAdminAccess(user: {
  email?: string | null;
  role?: string | null;
}): {
  isAdmin: boolean;
  needsRepair: boolean;
  expectedRole: string | null;
  expectedPlan: string | null;
} {
  const isAdmin = isUserAdmin(user.email, user.role);
  const needsRepair = adminNeedsRepair(user.email, user.role, undefined);
  const expectedRole = getAdminRoleOverride(user.email);
  const expectedPlan = getAdminPlanOverride(user.email);
  
  return {
    isAdmin,
    needsRepair,
    expectedRole,
    expectedPlan
  };
}

/**
 * Export the admin whitelist for debugging and reference
 */
export const ADMIN_WHITELIST = HARDCODED_ADMINS;
