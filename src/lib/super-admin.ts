/**
 * NUCLEAR OPTION: Super Admin System
 * 
 * This system provides ABSOLUTE, UNBREAKABLE admin access for the owner.
 * It bypasses ALL permission checks: subscriptions, roles, access controls.
 * 
 * IMPORTANT: Super admins still use their real profile data from the database.
 * The bypass only applies to permission/access checks, not to profile data.
 * This allows super admins to customize their profile while keeping god-mode powers.
 * 
 * Works purely on email matching - no database queries required for permission checks.
 */

// HARDCODED SUPER ADMIN EMAILS - These emails have GOD MODE access
const SUPER_ADMIN_EMAILS = [
  "maf@thrivewealthylife.com",
  "maf@app.thrivewealthylife.com",
  "iandre335@gmail.com"
];

/**
 * Check if an email is a super admin (ABSOLUTE AUTHORITY)
 */
export function isSuperAdmin(email: string | null | undefined): boolean {
  if (!email) return false;
  const normalizedEmail = email.toLowerCase().trim();
  return SUPER_ADMIN_EMAILS.includes(normalizedEmail);
}

/**
 * Check if current user object is a super admin
 */
export function isUserSuperAdmin(user: { email?: string | null } | null | undefined): boolean {
  return user?.email ? isSuperAdmin(user.email) : false;
}

/**
 * NUCLEAR BYPASS: Super admins bypass ALL checks
 * Use this before ANY permission, subscription, or access check
 */
export function superAdminBypass(email: string | null | undefined): boolean {
  const bypass = isSuperAdmin(email);
  if (bypass) {
    console.log("🚀 SUPER ADMIN BYPASS ACTIVATED for:", email);
  }
  return bypass;
}

/**
 * Get super admin profile override
 * Returns a guaranteed admin profile for super admin emails
 * 
 * NOTE: This is now only used as a FALLBACK when database profile doesn't exist.
 * Normal flow: Super admins use their real database profile with admin privileges.
 */
export function getSuperAdminProfile(email: string) {
  if (!isSuperAdmin(email)) return null;
  
  return {
    email,
    role: "owner" as const,
    plan: "lifetime" as const,
    is_super_admin: true,
    full_name: "Super Admin", // Default fallback name only
    // These don't matter for super admins but include for compatibility
    id: "00000000-0000-0000-0000-000000000000",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };
}

/**
 * Super admin permission check
 * Returns TRUE for super admins, regardless of actual permissions
 */
export function checkSuperAdminPermission(
  email: string | null | undefined,
  _permission: string // Ignored for super admins
): boolean {
  return superAdminBypass(email);
}

/**
 * Super admin subscription check
 * Returns TRUE for super admins, regardless of actual subscription
 */
export function checkSuperAdminSubscription(
  email: string | null | undefined
): boolean {
  return superAdminBypass(email);
}

/**
 * Export the super admin email list for reference
 */
export const SUPER_ADMIN_LIST = SUPER_ADMIN_EMAILS;
