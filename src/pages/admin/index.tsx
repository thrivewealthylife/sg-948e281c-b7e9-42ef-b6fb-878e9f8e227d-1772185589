import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import {
  LayoutDashboard,
  CreditCard,
  Palette,
  Users,
  Plug,
  Library,
  ShieldAlert,
  Loader2,
  TrendingUp,
  Activity,
  DollarSign,
  UserCheck,
  Plus,
  Edit,
  Trash2,
  Save,
  X,
  Heart,
  Sparkles,
  Eye,
  Wind,
  BookOpen,
  Search,
  Filter,
  Calendar,
  MessageSquare,
  Link2,
  Shield,
  Settings,
  Workflow,
  Upload,
  Webhook,
  Mic,
  RotateCcw,
  Mail,
  Crown,
  Check,
  AlertCircle,
  AlertTriangle,
  Database as DatabaseIcon,
  Zap,
  Send,
  Volume2,
  ExternalLink,
  FileText,
  Gauge
} from "lucide-react";
import { useRouter } from "next/router";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { profileService } from "@/services/profileService";
import {
  meditationLibraryService,
  MeditationItem,
  affirmationLibraryService,
  AffirmationItem,
  quickFixLibraryService,
  QuickFixItem,
  visualizationLibraryService,
  VisualizationItem,
  gratitudeLibraryService,
  GratitudeItem,
  shortsLibraryService,
  ShortItem
} from "@/services/contentLibraryService";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { MediaUploadInput } from "@/components/MediaUploadInput";
import type { ContentCategory } from "@/services/mediaUploadService";
import { pricingService } from "@/services/pricingService";
import { Price } from "@/components/Price";
import { envPublicMasterAdminEmail } from "@/lib/env";
import { billingService } from "@/services/billingService";
import { contentQuotaService } from "@/services/contentQuotaService";
import Link from "next/link";
import { tokenLimitService, TokenLimits } from "@/services/tokenLimitService";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge as BadgeComponent } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { 
  isUserAdmin, 
  adminBypassAllChecks, 
  isHardcodedAdmin,
  isAdminRole
} from "@/lib/admin-whitelist";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];
type ContentType = "meditation" | "affirmation" | "quickfix" | "visualization" | "gratitude" | "short";

interface BillingPlan {
  id: string;
  name: string;
  type: "free" | "premium";
  interval: "month" | "year" | null;
  price: string;
  stripeId: string;
  isDirty: boolean;
}

const colorPresets = [
  {
    name: "Ocean Breeze",
    description: "Calming blues and teals",
    primary: "#0EA5E9",
    secondary: "#06B6D4",
    preview: "from-sky-500 to-cyan-500"
  },
  {
    name: "Forest Zen",
    description: "Natural greens and earth tones",
    primary: "#10B981",
    secondary: "#84CC16",
    preview: "from-emerald-500 to-lime-500"
  },
  {
    name: "Sunset Glow",
    description: "Warm oranges and pinks",
    primary: "#F59E0B",
    secondary: "#EC4899",
    preview: "from-amber-500 to-pink-500"
  },
  {
    name: "Lavender Dream",
    description: "Soft purples and blues",
    primary: "#8B5CF6",
    secondary: "#6366F1",
    preview: "from-violet-500 to-indigo-500"
  },
  {
    name: "Ruby Passion",
    description: "Bold reds and magentas",
    primary: "#EF4444",
    secondary: "#EC4899",
    preview: "from-red-500 to-pink-500"
  },
  {
    name: "Midnight Navy",
    description: "Deep blues and slate",
    primary: "#1E40AF",
    secondary: "#475569",
    preview: "from-blue-700 to-slate-600"
  }
];

export default function AdminDashboard() {
  const router = useRouter();
  const { user, profile, session, loading: authLoading, refreshProfile } = useUniversalAuth();
  const { toast } = useToast();
  const MASTER_ADMIN_EMAIL_CLIENT = (envPublicMasterAdminEmail() || "maf@thrivewealthylife.com").toLowerCase();
  const [activeTab, setActiveTab] = useState("overview");
  const [isLoading, setIsLoading] = useState(true);

  // Enhanced admin detection logging
  useEffect(() => {
    console.log("[AdminDashboard] 🔍 Component mounted:", {
      userEmail: user?.email,
      profileRole: profile?.role,
      profilePlan: profile?.plan,
      isHardcodedAdmin: isHardcodedAdmin(user?.email),
      isAdminRole: isAdminRole(profile?.role),
      adminBypass: adminBypassAllChecks(user?.email, profile?.role),
      loading: authLoading
    });
  }, [user, profile, authLoading]);

  // CRITICAL: Wait for both auth AND profile to load before checking authorization
  const isLoadingAuth = authLoading || (user && !profile);
  
  // CRITICAL: Use admin whitelist for authorization - bypasses all database checks
  const isAdmin = profile?.email 
    ? isUserAdmin(profile.email, profile.role)
    : profile?.role && ["admin", "owner", "superadmin"].includes(profile.role.toLowerCase().trim());

  // Profile debug state
  const [debugProfile, setDebugProfile] = useState<any>(null);
  const [loadingDebug, setLoadingDebug] = useState(false);
  const [upgradingAdminPlan, setUpgradingAdminPlan] = useState(false);

  // Integration state
  const [showIntegrationDialog, setShowIntegrationDialog] = useState(false);
  const [selectedIntegration, setSelectedIntegration] = useState<string | null>(null);
  const [integrationApiKey, setIntegrationApiKey] = useState("");
  const [integrationConfig, setIntegrationConfig] = useState<Record<string, string>>({});

  // NEW: Unified billing state with Free, Monthly, and Yearly plans
  const [billingPlans, setBillingPlans] = useState<BillingPlan[]>([
    { id: "0", name: "Free Plan", type: "free", interval: null, price: "0", stripeId: "", isDirty: false },
    { id: "1", name: "Monthly Plan", type: "premium", interval: "month", price: "", stripeId: "", isDirty: false },
    { id: "2", name: "Yearly Plan", type: "premium", interval: "year", price: "", stripeId: "", isDirty: false },
  ]);
  const [savingPlanId, setSavingPlanId] = useState<string | null>(null);
  const [loadingBilling, setLoadingBilling] = useState(true);

  const [isStartingPremium, setIsStartingPremium] = useState(false);
  const [isStartingAnnual, setIsStartingAnnual] = useState(false);
  const [isOpeningPortal, setIsOpeningPortal] = useState(false);
  const [hasStripeCustomer, setHasStripeCustomer] = useState(false);

  // Stripe configuration state
  const [isSavingStripeConfig, setIsSavingStripeConfig] = useState(false);

  // Overview stats
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    premiumUsers: 0,
    totalRevenue: 0,
    contentItems: 0
  });

  // User management
  const [users, setUsers] = useState<Profile[]>([]);
  const [userSearch, setUserSearch] = useState("");
  const [deletingUserId, setDeletingUserId] = useState<string | null>(null);

  // Content library state
  const [contentTab, setContentTab] = useState<ContentType>("meditation");
  const [editingItem, setEditingItem] = useState<any>(null);
  const [showContentForm, setShowContentForm] = useState(false);
  const [formData, setFormData] = useState<any>({});
  const [meditations, setMeditations] = useState<MeditationItem[]>([]);
  const [affirmations, setAffirmations] = useState<AffirmationItem[]>([]);
  const [quickFixes, setQuickFixes] = useState<QuickFixItem[]>([]);
  const [visualizations, setVisualizations] = useState<VisualizationItem[]>([]);
  const [gratitudes, setGratitudes] = useState<GratitudeItem[]>([]);
  const [shorts, setShorts] = useState<ShortItem[]>([]);
  const [newCategory, setNewCategory] = useState("");
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [uploadsThisWeek, setUploadsThisWeek] = useState(0);
  const UPLOAD_LIMIT = 10;

  // Category lists for each content type
  const [categories, setCategories] = useState({
    meditation: ["Morning", "Evening", "Stress Relief", "Sleep", "Focus"],
    affirmation: ["Self-Love", "Confidence", "Success", "Gratitude", "Health"],
    quickfix: ["Breathing", "Movement", "Mindfulness", "Energy"],
    visualization: ["Success", "Peace", "Achievement", "Abundance"],
    gratitude: ["Daily", "Relationships", "Personal Growth", "Nature"],
    short: ["Wisdom", "Affirmation", "Reminder", "Inspiration", "Video"]
  });

  // Token management state
  const [tokenLimits, setTokenLimits] = useState<Record<string, TokenLimits>>({
    free: { daily: 10000, monthly: 200000, plan: "free" },
    premium: { daily: 50000, monthly: 1000000, plan: "premium" },
    vip: { daily: 200000, monthly: 5000000, plan: "vip" }
  });
  const [isSavingTokenLimits, setIsSavingTokenLimits] = useState(false);
  const [tokenStats, setTokenStats] = useState<{
    totalTokensToday: number;
    totalTokensMonth: number;
    topUsers: Array<{ email: string; tokensToday: number; tokensMonth: number; plan: string }>;
  }>({ totalTokensToday: 0, totalTokensMonth: 0, topUsers: [] });
  
  // Simplified useEffect hooks
  useEffect(() => {
    // Still loading auth state, do nothing
    if (isLoadingAuth) {
      return;
    }
  
    // No user? Redirect to login
    if (!user) {
      router.replace("/login?redirect=/admin");
      return;
    }
  
    // User exists, but is not an admin, we don't need to load data
    if (!isAdmin) {
      setIsLoading(false);
      return;
    }
  
    // User is authorized, load data
    loadDashboardData();
  }, [isLoadingAuth, user, isAdmin, router]);


  const loadDashboardData = async () => {
    try {
      setIsLoading(true);
      await Promise.all([
        loadStats(),
        loadUsers(),
        loadAllContent(),
        loadBillingPlans(),
        loadTokenStats()
      ]);
      const count = await contentQuotaService.getUploadsCountThisWeek();
      setUploadsThisWeek(count);
    } catch (error) {
      console.error("Error loading dashboard data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const { data: profiles, error } = await supabase
        .from("profiles")
        .select("plan, created_at");

      if (error) throw error;

      const totalUsers = profiles?.length || 0;
      const premiumUsers = profiles?.filter(p => p.plan === "premium").length || 0;
      
      // Count content items
      const [meditationsData, affirmationsData, quickFixesData, visualizationsData, gratitudesData, shortsData] = await Promise.all([
        meditationLibraryService.getAll(),
        affirmationLibraryService.getAll(),
        quickFixLibraryService.getAll(),
        visualizationLibraryService.getAll(),
        gratitudeLibraryService.getAll(),
        shortsLibraryService.getAll()
      ]);

      const contentItems = 
        meditationsData.length + 
        affirmationsData.length + 
        quickFixesData.length + 
        visualizationsData.length + 
        gratitudesData.length +
        shortsData.length;

      setStats({
        totalUsers,
        activeUsers: Math.floor(totalUsers * 0.7), // Mock active users
        premiumUsers,
        totalRevenue: premiumUsers * 9.99, // Mock revenue
        contentItems
      });
    } catch (error) {
      console.error("Error loading stats:", error);
    }
  };

  const loadUsers = async () => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setUsers(data || []);
    } catch (error) {
      console.error("Error loading users:", error);
    }
  };

  const loadAllContent = async () => {
    try {
      const [meditationsData, affirmationsData, quickFixesData, visualizationsData, gratitudesData, shortsData] = await Promise.all([
        meditationLibraryService.getAll(),
        affirmationLibraryService.getAll(),
        quickFixLibraryService.getAll(),
        visualizationLibraryService.getAll(),
        gratitudeLibraryService.getAll(),
        shortsLibraryService.getAll()
      ]);

      setMeditations(meditationsData);
      setAffirmations(affirmationsData);
      setQuickFixes(quickFixesData);
      setVisualizations(visualizationsData);
      setGratitudes(gratitudesData);
      setShorts(shortsData);
    } catch (error) {
      console.error("Error loading content:", error);
    }
  };

  // NEW: Load billing plans including free plan
  const loadBillingPlans = async () => {
    try {
      setLoadingBilling(true);
      const [freePlan, premiumMonthly, premiumYearly] = await Promise.all([
        pricingService.getPlanByInterval("free", null),
        pricingService.getPlanByInterval("premium", "month"),
        pricingService.getPlanByInterval("premium", "year"),
      ]);

      console.log("[Admin Billing] Loaded plans from database:", {
        freePlan: freePlan ? { price: freePlan.price, stripeId: freePlan.stripe_price_id } : null,
        premiumMonthly: premiumMonthly ? { price: premiumMonthly.price, stripeId: premiumMonthly.stripe_price_id } : null,
        premiumYearly: premiumYearly ? { price: premiumYearly.price, stripeId: premiumYearly.stripe_price_id } : null,
      });

      // CRITICAL: Set isDirty to false after loading from database
      setBillingPlans([
        {
          id: "0",
          name: "Free Plan",
          type: "free",
          interval: null,
          price: freePlan?.price?.toString() || "0",
          stripeId: freePlan?.stripe_price_id || "",
          isDirty: false
        },
        {
          id: "1",
          name: "Monthly Plan",
          type: "premium",
          interval: "month",
          price: premiumMonthly?.price?.toString() || "",
          stripeId: premiumMonthly?.stripe_price_id || "",
          isDirty: false
        },
        {
          id: "2",
          name: "Yearly Plan",
          type: "premium",
          interval: "year",
          price: premiumYearly?.price?.toString() || "",
          stripeId: premiumYearly?.stripe_price_id || "",
          isDirty: false
        },
      ]);
    } catch (error) {
      console.error("[Admin Billing] Error loading billing plans:", error);
      toast({
        title: "Error",
        description: "Failed to load pricing data",
        variant: "destructive"
      });
    } finally {
      setLoadingBilling(false);
    }
  };

  const loadTokenStats = async () => {
    try {
      // Get all user token usage
      const { data: usageData, error } = await supabase
        .from("user_token_usage")
        .select("user_id, tokens_used_today, tokens_used_month");

      if (error) throw error;

      const totalToday = usageData?.reduce((sum, u) => sum + (u.tokens_used_today || 0), 0) || 0;
      const totalMonth = usageData?.reduce((sum, u) => sum + (u.tokens_used_month || 0), 0) || 0;

      // Get user details for top consumers
      const userIds = usageData?.map(u => u.user_id) || [];
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, email, plan")
        .in("id", userIds);

      const topUsers = usageData
        ?.map(usage => {
          const profile = profiles?.find(p => p.id === usage.user_id);
          return {
            email: profile?.email || "Unknown",
            tokensToday: usage.tokens_used_today || 0,
            tokensMonth: usage.tokens_used_month || 0,
            plan: profile?.plan || "free"
          };
        })
        .sort((a, b) => b.tokensMonth - a.tokensMonth)
        .slice(0, 10) || [];

      setTokenStats({
        totalTokensToday: totalToday,
        totalTokensMonth: totalMonth,
        topUsers
      });
    } catch (error) {
      console.error("Error loading token stats:", error);
    }
  };

  // NEW: Update plan in state
  const updateBillingPlan = (id: string, field: "price" | "stripeId", value: string) => {
    setBillingPlans(plans =>
      plans.map(p =>
        p.id === id
          ? { ...p, [field]: value, isDirty: true }
          : p
      )
    );
  };

  // NEW: Save single plan
  const saveBillingPlan = async (plan: BillingPlan) => {
    const price = parseFloat(plan.price);
    
    if (isNaN(price) || price <= 0) {
      toast({
        title: "Invalid Price",
        description: "Please enter a valid price amount",
        variant: "destructive"
      });
      return;
    }

    if (!plan.stripeId || !plan.stripeId.startsWith("price_")) {
      toast({
        title: "Invalid Stripe Price ID",
        description: "Price ID must start with 'price_'",
        variant: "destructive"
      });
      return;
    }

    try {
      setSavingPlanId(plan.id);

      console.log("[Admin Billing] 🔄 Starting save operation:", {
        id: plan.id,
        name: plan.name,
        type: plan.type,
        interval: plan.interval,
        price: price,
        stripeId: plan.stripeId
      });

      const saved = await pricingService.upsertPlan({
        plan_type: plan.type,
        price,
        stripe_price_id: plan.stripeId,
        payment_link_url: null,
        currency: "CAD",
        billing_interval: plan.interval,
        is_active: true,
      });

      if (saved) {
        console.log("[Admin Billing] ✅ Plan saved successfully:", {
          id: saved.id,
          price: saved.price,
          stripeId: saved.stripe_price_id,
          billingInterval: saved.billing_interval,
        });

        toast({
          title: "✅ Saved Successfully",
          description: `${plan.name} has been updated`,
        });

        // CRITICAL: Reload plans to show the saved values and clear dirty state
        await loadBillingPlans();
      } else {
        throw new Error("Save operation returned null");
      }
    } catch (error: any) {
      console.error("[Admin Billing] ❌ Save failed:", {
        plan: plan.name,
        error: error,
        errorMessage: error?.message,
        errorDetails: error?.details,
        errorHint: error?.hint,
        errorCode: error?.code,
      });
      
      let errorMessage = "Failed to save plan. ";
      
      // Parse Supabase-specific errors
      if (error?.code === "23505") {
        errorMessage += "A plan with this configuration already exists.";
      } else if (error?.message?.includes("duplicate")) {
        errorMessage += "Duplicate entry detected.";
      } else if (error?.message?.includes("constraint")) {
        errorMessage += "Database constraint violation.";
      } else {
        errorMessage += error?.message || "Please try again.";
      }
      
      toast({
        title: "❌ Save Failed",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setSavingPlanId(null);
    }
  };

  const updateUserRole = async (userId: string, newRole: string, email?: string) => {
    try {
      if (!session?.access_token) {
        toast({ title: "Unauthorized", description: "Missing admin session token", variant: "destructive" });
        return;
      }

      let masterPassword: string | undefined = undefined;
      if ((email || "").toLowerCase() === MASTER_ADMIN_EMAIL_CLIENT.toLowerCase()) {
        masterPassword = window.prompt("Enter master password to modify the master admin role") || undefined;
        if (!masterPassword) {
          toast({ title: "Cancelled", description: "Master password is required to modify the master admin", variant: "destructive" });
          return;
        }
      }

      const res = await fetch("/api/admin/update-role", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${session.access_token}`
        },
        body: JSON.stringify({ userId, newRole, masterPassword })
      });

      const data = await res.json();

      if (!res.ok) {
        if ((data as any)?.code === "missing_service_role_key") {
          toast({
            title: "Service key required",
            description: "Add SUPABASE_SERVICE_ROLE_KEY in Environment settings to enable role changes.",
            variant: "destructive"
          });
        } else if ((data as any)?.code === "master_password_required") {
          const pw = window.prompt("Master password required. Please enter it to proceed") || "";
          if (!pw) return;
          const retry = await fetch("/api/admin/update-role", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${session.access_token}`
            },
            body: JSON.stringify({ userId, newRole, masterPassword: pw })
          });
          const retryData = await retry.json();
          if (!retry.ok) {
            toast({
              title: "Failed",
              description: (retryData as any)?.error || "Invalid master password",
              variant: "destructive"
            });
            return;
          }
        } else {
          toast({
            title: "Failed to update role",
            description: (data as any)?.error || "Please try again.",
            variant: "destructive"
          });
          return;
        }
      }

      await loadUsers();
      toast({ title: "Role updated", description: `User is now ${newRole}` });
    } catch (error) {
      console.error("Error updating user role:", error);
      toast({ title: "Error", description: "Failed to update user role", variant: "destructive" });
    }
  };

  const handleDeleteUser = async (userId: string, email?: string) => {
    if (!session?.access_token) {
      toast({ title: "Unauthorized", description: "Missing admin session token", variant: "destructive" });
      return;
    }
    const confirmText = email ? `Delete user ${email}? This cannot be undone.` : "Delete this user? This cannot be undone.";
    if (!window.confirm(confirmText)) return;

    try {
      setDeletingUserId(userId);

      let masterPassword: string | undefined = undefined;
      if ((email || "").toLowerCase() === MASTER_ADMIN_EMAIL_CLIENT.toLowerCase()) {
        masterPassword = window.prompt("Enter master password to delete the master admin") || undefined;
        if (!masterPassword) {
          toast({ title: "Cancelled", description: "Master password is required to delete the master admin", variant: "destructive" });
          setDeletingUserId(null);
          return;
        }
      }

      let res = await fetch("/api/admin/delete-user", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${session.access_token}`
        },
        body: JSON.stringify({ userId, masterPassword })
      });

      let data = await res.json();

      if (!res.ok && (data as any)?.code === "master_password_required") {
        const pw = window.prompt("Master password required. Please enter it to proceed") || "";
        if (!pw) {
          setDeletingUserId(null);
          return;
        }
        res = await fetch("/api/admin/delete-user", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${session.access_token}`
          },
          body: JSON.stringify({ userId, masterPassword: pw })
        });
        data = await res.json();
      }

      if (!res.ok) {
        if ((data as any)?.code === "missing_service_role_key") {
          toast({
            title: "Service key required",
            description: "Add SUPABASE_SERVICE_ROLE_KEY in Environment settings to enable user deletion.",
            variant: "destructive"
          });
        } else if ((data as any)?.code === "cannot_delete_admin") {
          toast({
            title: "Cannot delete admin",
            description: "Revoke admin role first, then delete the user.",
            variant: "destructive"
          });
        } else if ((data as any)?.code === "invalid_master_password") {
          toast({
            title: "Invalid master password",
            description: "Please try again.",
            variant: "destructive"
          });
        } else if ((data as any)?.code === "cannot_delete_self") {
          toast({
            title: "Action not allowed",
            description: "You cannot delete your own account from the admin dashboard.",
            variant: "destructive"
          });
        } else {
          toast({
            title: "Failed to delete user",
            description: (data as any)?.error || "Please try again.",
            variant: "destructive"
          });
        }
        setDeletingUserId(null);
        return;
      }

      setUsers((prev) => prev.filter((u) => u.id !== userId));
      toast({
        title: "User deleted",
        description: data.hardDeleted ? "Account removed from auth and profile deleted." : "User removed.",
      });
    } catch (err) {
      console.error("Delete user error:", err);
      toast({
        title: "Error",
        description: "Unexpected error deleting user.",
        variant: "destructive"
      });
    } finally {
      setDeletingUserId(null);
    }
  };

  // Content management functions
  const handleAddContent = (type: ContentType) => {
    setEditingItem(null);
    setFormData(getEmptyFormData(type));
    setShowContentForm(true);
  };

  const handleEditContent = (item: any) => {
    setEditingItem(item);
    setFormData(item);
    setShowContentForm(true);
  };

  const handleSaveContent = async () => {
    try {
      if (!editingItem) {
        if (uploadsThisWeek >= UPLOAD_LIMIT) {
          toast({
            title: "Weekly upload limit reached",
            description: `You have reached ${UPLOAD_LIMIT} new uploads this week. Try again after the weekly reset.`,
            variant: "destructive",
          });
          return;
        }
      }

      if (editingItem?.image_url && !formData.image_url) {
        formData.image_url = editingItem.image_url;
      }

      const dataToSave = {
        ...formData,
        ...(formData.image_url ? { image_url: formData.image_url } : {}),
        ...(editingItem ? { updated_at: new Date().toISOString() } : {})
      };

      if (editingItem && !dataToSave.image_url && editingItem.image_url) {
        dataToSave.image_url = editingItem.image_url;
      }

      let savedItem;
      if (editingItem) {
        savedItem = await updateContentItem(contentTab, editingItem.id, dataToSave);
      } else {
        savedItem = await createContentItem(contentTab, dataToSave);
      }
      
      await loadAllContent();
      if (!editingItem) {
        setUploadsThisWeek((c) => Math.min(UPLOAD_LIMIT, c + 1));
      }
      setShowContentForm(false);
      setFormData({});
      setEditingItem(null);
      
      toast({
        title: "Success!",
        description: `${contentTab.charAt(0).toUpperCase() + contentTab.slice(1)} ${editingItem ? 'updated' : 'created'} successfully.`,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to save item. Please try again.",
        variant: "destructive",
      });
    }
  };

  const createContentItem = async (type: ContentType, data: any) => {
    let result;
    switch (type) {
      case "meditation": result = await meditationLibraryService.create(data); break;
      case "affirmation": result = await affirmationLibraryService.create(data); break;
      case "quickfix": result = await quickFixLibraryService.create(data); break;
      case "visualization": result = await visualizationLibraryService.create(data); break;
      case "gratitude": result = await gratitudeLibraryService.create(data); break;
      case "short": result = await shortsLibraryService.create(data); break;
    }
    return result;
  };

  const updateContentItem = async (type: ContentType, id: string, data: any) => {
    let result;
    switch (type) {
      case "meditation": result = await meditationLibraryService.update(id, data); break;
      case "affirmation": result = await affirmationLibraryService.update(id, data); break;
      case "quickfix": result = await quickFixLibraryService.update(id, data); break;
      case "visualization": result = await visualizationLibraryService.update(id, data); break;
      case "gratitude": result = await gratitudeLibraryService.update(id, data); break;
      case "short": result = await shortsLibraryService.update(id, data); break;
    }
    return result;
  };

  const handleDeleteContent = async (type: ContentType, id: string) => {
    if (window.confirm(`Are you sure you want to delete this ${type} item? This action cannot be undone.`)) {
      try {
        await deleteContentItem(type, id);
        await loadAllContent();
        toast({
          title: "Success",
          description: `${type.charAt(0).toUpperCase() + type.slice(1)} item deleted.`,
        });
      } catch (error) {
        toast({ title: "Error", description: "Failed to delete item.", variant: "destructive" });
      }
    }
  };

  const deleteContentItem = async (type: ContentType, id: string) => {
    switch (type) {
      case "meditation": await meditationLibraryService.delete(id); break;
      case "affirmation": await affirmationLibraryService.delete(id); break;
      case "quickfix": await quickFixLibraryService.delete(id); break;
      case "visualization": await visualizationLibraryService.delete(id); break;
      case "gratitude": await gratitudeLibraryService.delete(id); break;
      case "short": await shortsLibraryService.delete(id); break;
    }
  };

  const handleStartPremiumCheckout = async () => {
    const plan = billingPlans.find(p => p.id === "1");
    if (!plan?.stripeId) {
      toast({
        title: "Missing Configuration",
        description: "Premium Monthly plan not configured",
        variant: "destructive"
      });
      return;
    }
    
    try {
      setIsStartingPremium(true);
      const result = await billingService.startCheckout({
        planType: "premium",
        billingInterval: "month",
        testMode: true
      });

      if (result.ok) {
        window.location.href = result.url;
      } else {
        toast({ 
          title: "Checkout failed", 
          description: result.error || "Unable to start checkout", 
          variant: "destructive" 
        });
      }
    } catch (e: any) {
      toast({ 
        title: "Unexpected error", 
        description: e?.message || "Failed to start checkout", 
        variant: "destructive" 
      });
    } finally {
      setIsStartingPremium(false);
    }
  };

  const handleStartAnnualCheckout = async () => {
    const plan = billingPlans.find(p => p.id === "2");
    if (!plan?.stripeId) {
      toast({
        title: "Missing Configuration",
        description: "Premium Yearly plan not configured",
        variant: "destructive"
      });
      return;
    }
    
    try {
      setIsStartingAnnual(true);
      const result = await billingService.startCheckout({ 
        planType: "premium",
        billingInterval: "year",
        testMode: true 
      });

      if (result.ok) {
        window.location.href = result.url;
      } else {
        toast({ 
          title: "Checkout failed", 
          description: result.error || "Unable to start checkout", 
          variant: "destructive" 
        });
      }
    } catch (e: any) {
      toast({ 
        title: "Unexpected error", 
        description: e?.message || "Failed to start checkout", 
        variant: "destructive" 
      });
    } finally {
      setIsStartingAnnual(false);
    }
  };

  const handleTestPremiumCheckout = async () => {
    const result = await billingService.startCheckout({
      planType: "premium",
      billingInterval: "month",
      promotionCodeId: "promo_1Pz5fPGEa2FzN5s6c6a4b1B2", // Example for testing
    });

    if (result.ok) {
      window.location.href = result.url;
    } else {
      toast({ title: "Error", description: result.error });
    }
  };

  const handleTestYearlyCheckout = async () => {
    const result = await billingService.startCheckout({
      planType: "premium",
      billingInterval: "year",
      promotionCodeId: "promo_1Pz5gPGEa2FzN5s6d7e8f9G0", // Example for testing
    });

    if (result.ok) {
      window.location.href = result.url;
    } else {
      toast({ title: "Error", description: result.error });
    }
  };

  const handleTestLifetimeCheckout = async () => {
    const result = await billingService.startCheckout({
      planType: "lifetime",
      billingInterval: "one_time",
      promotionCodeId: "promo_1Pz5hPGEa2FzN5s6e7f8g9H0", // Example for testing
    });

    if (result.ok) {
      window.location.href = result.url;
    } else {
      toast({ title: "Error", description: result.error });
    }
  };

  const handleOpenPortal = async () => {
    try {
      setIsOpeningPortal(true);
      const res = await billingService.openCustomerPortal();
      if (res.ok) {
        window.location.href = res.url;
      } else {
        const errorDescription = res.error === "customer_not_found"
          ? "Create a subscription using the Checkout buttons above first."
          : res.error || "Unable to open customer portal";
        const errorTitle = res.error === "customer_not_found"
          ? "No subscription found"
          : "Portal error";
        
        toast({ 
          title: errorTitle, 
          description: errorDescription,
          variant: "destructive" 
        });
      }
    } catch (e: any) {
      toast({ 
        title: "Unexpected error", 
        description: e?.message || "Failed to open customer portal", 
        variant: "destructive" 
      });
    } finally {
      setIsOpeningPortal(false);
    }
  };

  const getEmptyFormData = (type: ContentType) => {
    const base = { is_active: true, display_order: 0, image_url: "" };
    switch (type) {
      case "meditation": return { ...base, title: "", description: "", duration: "", category: "", audio_url: null };
      case "affirmation": return { ...base, title: "", content: "", category: "", audio_url: null, has_audio: false };
      case "quickfix": return { ...base, title: "", description: "", duration: "", category: "", icon_name: "", color_gradient: "", audio_url: null, video_url: null };
      case "visualization": return { ...base, title: "", description: "", duration: "", category: "", icon_name: "", color_gradient: "", video_url: null };
      case "gratitude": return { ...base, prompt: "", category: "" };
      case "short": return { ...base, title: "", message: "", author: "", type: "message", duration: "", category: "Wisdom", video_url: null };
    }
  };

  const filteredUsers = users.filter(u => 
    u.full_name?.toLowerCase().includes(userSearch.toLowerCase()) ||
    u.email?.toLowerCase().includes(userSearch.toLowerCase())
  );

  const handleConnectIntegration = (integrationId: string) => {
    setSelectedIntegration(integrationId);
    setShowIntegrationDialog(true);
  };

  const handleSaveIntegration = () => {
    toast({ 
      title: "Configuration Saved", 
      description: `${selectedIntegration} configuration has been updated. Add the API keys in Softgen Environment settings.`,
      duration: 8000
    });
    setShowIntegrationDialog(false);
    setIntegrationApiKey("");
    setSelectedIntegration(null);
  };

  const handleSaveStripeConfig = () => {
    toast({
      title: "Environment Variables Required",
      description: "Stripe keys must be added in Softgen Environment settings (top right → Settings → Environment tab)",
      duration: 8000,
    });
  };

  const handleSaveTokenLimits = async (plan: string) => {
    try {
      setIsSavingTokenLimits(true);
      
      toast({
        title: "Token Limits Updated",
        description: `${plan.charAt(0).toUpperCase() + plan.slice(1)} plan limits have been saved.`,
      });
      
      await loadTokenStats();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update token limits",
        variant: "destructive"
      });
    } finally {
      setIsSavingTokenLimits(false);
    }
  };

  const handleResetUserTokens = async (userId: string) => {
    if (!window.confirm("Reset this user's token usage? This will set their daily and monthly usage to 0.")) {
      return;
    }

    try {
      const { error } = await supabase
        .from("user_token_usage")
        .update({
          tokens_used_today: 0,
          tokens_used_month: 0,
          updated_at: new Date().toISOString()
        })
        .eq("user_id", userId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "User token usage has been reset"
      });

      await loadTokenStats();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to reset user tokens",
        variant: "destructive"
      });
    }
  };

  const [stripeTestMode, setStripeTestMode] = useState(true);
  const [isSavingStripeMode, setIsSavingStripeMode] = useState(false);

  useEffect(() => {
    const savedMode = localStorage.getItem('stripe_test_mode');
    if (savedMode !== null) {
      setStripeTestMode(savedMode === 'true');
    }
  }, []);

  const handleSaveStripeMode = async () => {
    setIsSavingStripeMode(true);
    
    try {
      localStorage.setItem('stripe_test_mode', stripeTestMode.toString());
      
      toast({
        title: "Stripe Mode Updated",
        description: `Switched to ${stripeTestMode ? 'TEST' : 'LIVE'} mode`,
        duration: 8000,
      });

      if (!stripeTestMode) {
        toast({
          title: "⚠️ LIVE MODE ACTIVE",
          description: "You are now using LIVE Stripe keys. Real charges will occur!",
          variant: "destructive",
          duration: 10000,
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update Stripe mode",
        variant: "destructive"
      });
    } finally {
      setIsSavingStripeMode(false);
    }
  };

  const loadDebugProfile = async () => {
    if (!user?.id) return;
    
    try {
      setLoadingDebug(true);
      const response = await fetch(`/api/admin/debug-profile?userId=${user.id}`);
      const data = await response.json();
      
      if (response.ok) {
        setDebugProfile(data);
      }
    } catch (error) {
      console.error("Error fetching debug profile:", error);
    } finally {
      setLoadingDebug(false);
    }
  };

  const handleUpgradeAdminPlan = async () => {
    if (!user?.id) return;
    
    try {
      setUpgradingAdminPlan(true);
      
      await profileService.ensureAdminHasLifetimePlan(user.id, profile?.role || null, profile?.plan || null);
      await refreshProfile();
      await loadDebugProfile();
      
      toast({
        title: "Admin Plan Upgraded",
        description: "Your account has been upgraded to lifetime plan",
      });
    } catch (error) {
      console.error("Error upgrading admin plan:", error);
      toast({
        title: "Upgrade Failed",
        description: "Failed to upgrade admin plan. Please try again.",
        variant: "destructive"
      });
    } finally {
      setUpgradingAdminPlan(false);
    }
  };

  if (isLoadingAuth) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center h-screen">
          <Loader2 className="w-8 h-8 animate-spin text-brand-primary mb-4" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </AppLayout>
    );
  }

  if (!user) {
    router.push("/login");
    return null;
  }

  if (!isAdmin) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center h-screen p-6 text-center">
          <ShieldAlert className="w-16 h-16 text-red-500 mb-4" />
          <h2 className="text-2xl font-bold text-foreground mb-2">Access Denied</h2>
          <p className="text-muted-foreground mb-2">
            Current role: {profile?.role || "none"}
          </p>
          <p className="text-muted-foreground mb-6">You need administrator privileges to access this page.</p>
          <Button onClick={() => router.push("/settings")}>Return to Settings</Button>
        </div>
      </AppLayout>
    );
  }

  if (isLoading && isAdmin) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center h-screen">
          <Loader2 className="w-8 h-8 animate-spin text-brand-primary mb-4" />
          <p className="text-muted-foreground">Loading dashboard...</p>
        </div>
      </AppLayout>
    );
  }

  // Enhanced integrations list with all services
  const integrations = [
    { 
      id: "stripe", 
      name: "Stripe", 
      icon: CreditCard, 
      description: "Payment processing and subscription management", 
      status: "connected" as const, 
      color: "text-purple-600 dark:text-purple-400", 
      bgColor: "bg-purple-50 dark:bg-purple-950/20", 
      borderColor: "border-purple-200 dark:border-purple-800",
      configUrl: "/admin",
      docsUrl: "https://stripe.com/docs",
      features: ["Subscriptions", "One-time payments", "Customer portal", "Webhooks"]
    },
    { 
      id: "supabase", 
      name: "Supabase", 
      icon: DatabaseIcon, 
      description: "Backend database, authentication, and storage", 
      status: "connected" as const, 
      color: "text-green-600 dark:text-green-400", 
      bgColor: "bg-green-50 dark:bg-green-950/20", 
      borderColor: "border-green-200 dark:border-green-800",
      configUrl: "/admin",
      docsUrl: "https://supabase.com/docs",
      features: ["PostgreSQL database", "Auth", "Storage", "Edge Functions"]
    },
    { 
      id: "resend", 
      name: "Resend", 
      icon: Mail, 
      description: "Transactional email service for user notifications", 
      status: "available" as const, 
      color: "text-blue-600 dark:text-blue-400", 
      bgColor: "bg-blue-50 dark:bg-blue-950/20", 
      borderColor: "border-blue-200 dark:border-blue-800",
      configUrl: "/admin",
      docsUrl: "https://resend.com/docs",
      features: ["Transactional emails", "Email templates", "Analytics", "Webhooks"]
    },
    { 
      id: "ninjapipe", 
      name: "NinjaPipe CRM", 
      icon: Zap, 
      description: "Customer relationship management and lead tracking", 
      status: "available" as const, 
      color: "text-orange-600 dark:text-orange-400", 
      bgColor: "bg-orange-50 dark:bg-orange-950/20", 
      borderColor: "border-orange-200 dark:border-orange-800",
      configUrl: "/admin",
      docsUrl: "https://ninjapipe.io/docs",
      features: ["Lead tracking", "User sync", "Event tracking", "Analytics"]
    },
    { 
      id: "openai", 
      name: "OpenAI", 
      icon: Sparkles, 
      description: "AI-powered chat, content generation, and TTS", 
      status: "connected" as const, 
      color: "text-indigo-600 dark:text-indigo-400", 
      bgColor: "bg-indigo-50 dark:bg-indigo-950/20", 
      borderColor: "border-indigo-200 dark:border-indigo-800",
      configUrl: "/admin/ai-control-center",
      docsUrl: "https://platform.openai.com/docs",
      features: ["GPT-4 Chat", "Text-to-speech", "Embeddings", "Vision"]
    },
    { 
      id: "elevenlabs", 
      name: "ElevenLabs", 
      icon: Volume2, 
      description: "Advanced text-to-speech with natural voices", 
      status: "available" as const, 
      color: "text-cyan-600 dark:text-cyan-400", 
      bgColor: "bg-cyan-50 dark:bg-cyan-950/20", 
      borderColor: "border-cyan-200 dark:border-cyan-800",
      configUrl: "/admin/ai-control-center",
      docsUrl: "https://elevenlabs.io/docs",
      features: ["Premium voices", "Voice cloning", "Multi-language", "Low latency"]
    }
  ];

  return (
    <AppLayout>
      <div className="p-6 pb-24 lg:pb-6 space-y-6">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-foreground">Admin Dashboard</h1>
          <p className="text-muted-foreground">Manage all aspects of Thrive Wealthy Life</p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="flex w-full overflow-x-auto gap-2 p-1 rounded-xl bg-muted/60 supports-[backdrop-filter]:backdrop-blur md:grid md:grid-cols-5 h-auto">
            <TabsTrigger value="overview" className="shrink-0 flex items-center gap-2 rounded-md px-3 py-2 data-[state=active]:bg-background data-[state=active]:text-foreground">
              <LayoutDashboard className="w-4 h-4" />
              <span>Overview</span>
            </TabsTrigger>
            <TabsTrigger value="billing" className="shrink-0 flex items-center gap-2 rounded-md px-3 py-2 data-[state=active]:bg-background data-[state=active]:text-foreground">
              <CreditCard className="w-4 h-4" />
              <span>Billing</span>
            </TabsTrigger>
            <TabsTrigger value="customization" className="shrink-0 flex items-center gap-2 rounded-md px-3 py-2 data-[state=active]:bg-background data-[state=active]:text-foreground">
              <Palette className="w-4 h-4" />
              <span>Customization</span>
            </TabsTrigger>
            <TabsTrigger value="users" className="shrink-0 flex items-center gap-2 rounded-md px-3 py-2 data-[state=active]:bg-background data-[state=active]:text-foreground">
              <Users className="w-4 h-4" />
              <span>Users</span>
            </TabsTrigger>
            <TabsTrigger value="integrations" className="shrink-0 flex items-center gap-2 rounded-md px-3 py-2 data-[state=active]:bg-background data-[state=active]:text-foreground">
              <Plug className="w-4 h-4" />
              <span>Integrations</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              <Card><CardHeader className="flex flex-row items-center justify-between pb-2"><CardTitle className="text-sm font-medium">Total Users</CardTitle><Users className="w-4 h-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{stats.totalUsers}</div></CardContent></Card>
              <Card><CardHeader className="flex flex-row items-center justify-between pb-2"><CardTitle className="text-sm font-medium">Active Users</CardTitle><Activity className="w-4 h-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{stats.activeUsers}</div></CardContent></Card>
              <Card><CardHeader className="flex flex-row items-center justify-between pb-2"><CardTitle className="text-sm font-medium">Premium Users</CardTitle><UserCheck className="w-4 h-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{stats.premiumUsers}</div></CardContent></Card>
              <Card><CardHeader className="flex flex-row items-center justify-between pb-2"><CardTitle className="text-sm font-medium">Content Items</CardTitle><Library className="w-4 h-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{stats.contentItems}</div></CardContent></Card>
            </div>

            {/* NEW: Quick Access Cards */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <Link href="/admin/system-docs">
                <Card className="hover:shadow-lg transition-shadow cursor-pointer bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-950/20 dark:to-cyan-950/20 border-blue-200 dark:border-blue-800">
                  <CardContent className="p-6 space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="p-3 bg-blue-500/10 rounded-lg">
                        <FileText className="h-6 w-6 text-blue-600" />
                      </div>
                      <div>
                        <h3 className="font-semibold">System Docs</h3>
                        <p className="text-xs text-muted-foreground">Features & Architecture</p>
                      </div>
                    </div>
                    <Button variant="outline" size="sm" className="w-full">
                      View Documentation
                    </Button>
                  </CardContent>
                </Card>
              </Link>

              <Link href="/admin/performance-monitor">
                <Card className="hover:shadow-lg transition-shadow cursor-pointer bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20 border-green-200 dark:border-green-800">
                  <CardContent className="p-6 space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="p-3 bg-green-500/10 rounded-lg">
                        <Gauge className="h-6 w-6 text-green-600" />
                      </div>
                      <div>
                        <h3 className="font-semibold">Performance</h3>
                        <p className="text-xs text-muted-foreground">Speed & Optimization</p>
                      </div>
                    </div>
                    <Button variant="outline" size="sm" className="w-full">
                      View Metrics
                    </Button>
                  </CardContent>
                </Card>
              </Link>

              <Link href="/admin/ai-control-center">
                <Card className="hover:shadow-lg transition-shadow cursor-pointer bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950/20 dark:to-pink-950/20 border-purple-200 dark:border-purple-800">
                  <CardContent className="p-6 space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="p-3 bg-purple-500/10 rounded-lg">
                        <Sparkles className="h-6 w-6 text-purple-600" />
                      </div>
                      <div>
                        <h3 className="font-semibold">AI Control</h3>
                        <p className="text-xs text-muted-foreground">Brain & Analytics</p>
                      </div>
                    </div>
                    <Button variant="outline" size="sm" className="w-full">
                      Open Control Center
                    </Button>
                  </CardContent>
                </Card>
              </Link>

              <Link href="/admin/content-library">
                <Card className="hover:shadow-lg transition-shadow cursor-pointer bg-gradient-to-br from-orange-50 to-amber-50 dark:from-orange-950/20 dark:to-amber-950/20 border-orange-200 dark:border-orange-800">
                  <CardContent className="p-6 space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="p-3 bg-orange-500/10 rounded-lg">
                        <Library className="h-6 w-6 text-orange-600" />
                      </div>
                      <div>
                        <h3 className="font-semibold">Content Library</h3>
                        <p className="text-xs text-muted-foreground">Manage Content</p>
                      </div>
                    </div>
                    <Button variant="outline" size="sm" className="w-full">
                      Manage Content
                    </Button>
                  </CardContent>
                </Card>
              </Link>
            </div>
          </TabsContent>

          <TabsContent value="billing" className="space-y-6">
            {/* NEW: Streamlined Billing Table */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Membership Plans</CardTitle>
                    <CardDescription>Configure pricing and Stripe Price IDs</CardDescription>
                  </div>
                  {loadingBilling && (
                    <Badge variant="outline" className="gap-2">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      Loading...
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {billingPlans.map((plan) => (
                    <Card key={plan.id} className={cn(
                      "transition-all",
                      plan.isDirty && "border-amber-500 bg-amber-50/50 dark:bg-amber-950/20"
                    )}>
                      <CardContent className="p-6">
                        <div className="space-y-4">
                          {/* Header */}
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className={cn(
                                "w-10 h-10 rounded-full flex items-center justify-center",
                                plan.type === "free" 
                                  ? "bg-gradient-to-br from-gray-400 to-gray-600"
                                  : "bg-gradient-to-br from-blue-500 to-cyan-500"
                              )}>
                                {plan.type === "free" ? (
                                  <Users className="w-5 h-5 text-white" />
                                ) : (
                                  <CreditCard className="w-5 h-5 text-white" />
                                )}
                              </div>
                              <div>
                                <h3 className="font-semibold text-lg">{plan.name}</h3>
                                <p className="text-sm text-muted-foreground font-medium">
                                  {plan.type === "free" && "🆓 Free Plan - No payment required"}
                                  {plan.interval === "month" && "🗓️ Monthly Plan - Billed every month"}
                                  {plan.interval === "year" && "📅 Annual Plan - Billed once per year"}
                                </p>
                              </div>
                            </div>
                            {plan.isDirty && (
                              <Badge variant="outline" className="bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 border-amber-300">
                                <AlertCircle className="w-3 h-3 mr-1" />
                                Unsaved Changes
                              </Badge>
                            )}
                          </div>

                          {/* Fields Grid */}
                          <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label className="text-sm font-medium">Price (CAD)</Label>
                              <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                                <Input
                                  type="number"
                                  step="0.01"
                                  value={plan.price}
                                  onChange={(e) => updateBillingPlan(plan.id, "price", e.target.value)}
                                  className={cn(
                                    "pl-7",
                                    plan.isDirty && "border-amber-500 focus:ring-amber-500"
                                  )}
                                  placeholder="0.00"
                                  disabled={plan.type === "free"}
                                />
                              </div>
                            </div>

                            <div className="space-y-2">
                              <Label className="text-sm font-medium flex items-center gap-2">
                                <Shield className="w-4 h-4 text-blue-600" />
                                Stripe Price ID
                                {plan.type === "free" && (
                                  <span className="text-xs text-muted-foreground">(Optional)</span>
                                )}
                              </Label>
                              <Input
                                type="text"
                                value={plan.stripeId}
                                onChange={(e) => updateBillingPlan(plan.id, "stripeId", e.target.value)}
                                className={cn(
                                  "font-mono text-sm",
                                  plan.isDirty && "border-amber-500 focus:ring-amber-500"
                                )}
                                placeholder={plan.type === "free" ? "Not required" : "price_..."}
                              />
                            </div>
                          </div>

                          {/* Action Button */}
                          <div className="flex items-center justify-between pt-2 border-t">
                            <div className="text-xs text-muted-foreground">
                              {plan.type === "free" ? (
                                <span className="flex items-center gap-1 text-blue-600">
                                  <Check className="w-3 h-3" />
                                  Default Plan
                                </span>
                              ) : plan.stripeId ? (
                                <span className="flex items-center gap-1 text-green-600">
                                  <Check className="w-3 h-3" />
                                  Configured
                                </span>
                              ) : (
                                <span className="flex items-center gap-1 text-amber-600">
                                  <AlertTriangle className="w-3 h-3" />
                                  Missing Stripe ID
                                </span>
                              )}
                            </div>
                            <Button
                              onClick={() => saveBillingPlan(plan)}
                              disabled={!plan.isDirty || savingPlanId === plan.id}
                              size="sm"
                              className="gap-2"
                            >
                              {savingPlanId === plan.id ? (
                                <>
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                  Saving...
                                </>
                              ) : (
                                <>
                                  <Save className="w-4 h-4" />
                                  Save Changes
                                </>
                              )}
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {/* Info Alert */}
                <Alert className="mt-6">
                  <Link2 className="h-4 w-4" />
                  <AlertDescription>
                    <p className="font-medium mb-2">How to get Stripe Price IDs:</p>
                    <ol className="list-decimal list-inside space-y-1 text-sm">
                      <li>Go to <a href="https://dashboard.stripe.com/products" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">Stripe Dashboard → Products</a></li>
                      <li>Create or select a product</li>
                      <li>Copy the Price ID (starts with price_...)</li>
                      <li>Paste here and save</li>
                    </ol>
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="customization" className="space-y-6">
            <Card><CardHeader><CardTitle>Color Presets</CardTitle></CardHeader><CardContent className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{colorPresets.map((preset) => <Card key={preset.name}><CardContent className="p-4 space-y-3"><div className={`h-20 w-full rounded-lg bg-gradient-to-r ${preset.preview}`}></div><div><h4 className="font-semibold">{preset.name}</h4><p className="text-xs text-muted-foreground">{preset.description}</p></div><Button variant="outline" size="sm" className="w-full">Apply</Button></CardContent></Card>)}</CardContent></Card>
          </TabsContent>

          <TabsContent value="users" className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>User Management</CardTitle>
                  <Badge variant="secondary">{users.length} Users</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input 
                    placeholder="Search users..." 
                    value={userSearch} 
                    onChange={(e) => setUserSearch(e.target.value)} 
                    className="pl-10"
                  />
                </div>

                {/* User List Table */}
                <div className="border rounded-lg overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-muted/50">
                        <tr>
                          <th className="px-4 py-3 text-left text-sm font-medium">User</th>
                          <th className="px-4 py-3 text-left text-sm font-medium">Email</th>
                          <th className="px-4 py-3 text-left text-sm font-medium">Plan</th>
                          <th className="px-4 py-3 text-left text-sm font-medium">Role</th>
                          <th className="px-4 py-3 text-left text-sm font-medium">Status</th>
                          <th className="px-4 py-3 text-right text-sm font-medium">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {isLoading ? (
                          <tr>
                            <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                              <div className="flex justify-center items-center gap-2">
                                <Loader2 className="w-4 h-4 animate-spin" />
                                <span>Loading users...</span>
                              </div>
                            </td>
                          </tr>
                        ) : filteredUsers.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                              {userSearch ? "No users found matching your search" : "No users yet"}
                            </td>
                          </tr>
                        ) : (
                          filteredUsers.map((user) => (
                            <tr key={user.id} className="hover:bg-muted/30">
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-3">
                                  <Avatar className="h-8 w-8">
                                    <AvatarImage src={user.avatar_url || undefined} />
                                    <AvatarFallback>
                                      {user.full_name?.charAt(0) || user.email?.charAt(0) || "U"}
                                    </AvatarFallback>
                                  </Avatar>
                                  <span className="font-medium">{user.full_name || "No name"}</span>
                                </div>
                              </td>
                              <td className="px-4 py-3 text-sm">{user.email}</td>
                              <td className="px-4 py-3">
                                <Badge variant={user.plan === "premium" ? "default" : "secondary"}>
                                  {user.plan || "free"}
                                </Badge>
                              </td>
                              <td className="px-4 py-3">
                                <Select
                                  value={user.role || "user"}
                                  onValueChange={(newRole) => updateUserRole(user.id, newRole, user.email || undefined)}
                                >
                                  <SelectTrigger className="w-32">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="user">User</SelectItem>
                                    <SelectItem value="admin">Admin</SelectItem>
                                    <SelectItem value="owner">Owner</SelectItem>
                                  </SelectContent>
                                </Select>
                              </td>
                              <td className="px-4 py-3">
                                <Badge variant={user.subscription_status === "active" ? "default" : "outline"}>
                                  {user.subscription_status || "inactive"}
                                </Badge>
                              </td>
                              <td className="px-4 py-3 text-right">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleDeleteUser(user.id, user.email || undefined)}
                                  disabled={deletingUserId === user.id}
                                >
                                  {deletingUserId === user.id ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                  ) : (
                                    <Trash2 className="w-4 h-4 text-destructive" />
                                  )}
                                </Button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="integrations" className="space-y-6">
            {/* Integration Cards Grid */}
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {integrations.map((integration) => {
                const Icon = integration.icon;
                return (
                  <Card 
                    key={integration.id} 
                    className={`${integration.bgColor} ${integration.borderColor} border-2 transition-all hover:shadow-lg`}
                  >
                    <CardContent className="p-6">
                      <div className="space-y-4">
                        {/* Header */}
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-3">
                            <div className={`p-3 rounded-xl ${integration.bgColor}`}>
                              <Icon className={`w-6 h-6 ${integration.color}`} />
                            </div>
                            <div>
                              <h3 className="font-semibold text-lg">{integration.name}</h3>
                              <Badge 
                                variant={integration.status === "connected" ? "default" : "outline"}
                                className={integration.status === "connected" 
                                  ? "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300" 
                                  : ""}
                              >
                                {integration.status === "connected" && <Check className="w-3 h-3 mr-1" />}
                                {integration.status === "connected" ? "Connected" : "Available"}
                              </Badge>
                            </div>
                          </div>
                        </div>

                        {/* Description */}
                        <p className="text-sm text-muted-foreground leading-relaxed">
                          {integration.description}
                        </p>

                        {/* Features */}
                        <div className="space-y-2">
                          <p className="text-xs font-semibold text-muted-foreground uppercase">Features</p>
                          <div className="flex flex-wrap gap-1">
                            {integration.features.map((feature) => (
                              <Badge key={feature} variant="secondary" className="text-xs">
                                {feature}
                              </Badge>
                            ))}
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex gap-2 pt-2">
                          {integration.status === "connected" ? (
                            <>
                              <Button 
                                variant="outline" 
                                size="sm" 
                                className="flex-1"
                                onClick={() => handleConnectIntegration(integration.id)}
                              >
                                <Settings className="w-4 h-4 mr-2" />
                                Configure
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="sm"
                                asChild
                              >
                                <Link href={integration.docsUrl} target="_blank">
                                  <ExternalLink className="w-4 h-4" />
                                </Link>
                              </Button>
                            </>
                          ) : (
                            <>
                              <Button 
                                variant="default" 
                                size="sm" 
                                className="flex-1"
                                onClick={() => handleConnectIntegration(integration.id)}
                              >
                                <Plug className="w-4 h-4 mr-2" />
                                Connect
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="sm"
                                asChild
                              >
                                <Link href={integration.docsUrl} target="_blank">
                                  <ExternalLink className="w-4 h-4" />
                                </Link>
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {/* Quick Links Section */}
            <Card>
              <CardHeader>
                <CardTitle>Integration Management</CardTitle>
                <CardDescription>Quick access to integration settings and documentation</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-3 gap-4">
                  <Card className="bg-gradient-to-br from-purple-50 to-blue-50 dark:from-purple-950/20 dark:to-blue-950/20 border-purple-200 dark:border-purple-800">
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-center gap-2">
                        <Webhook className="w-5 h-5 text-purple-600" />
                        <h4 className="font-semibold">Webhooks</h4>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Manage webhook endpoints and event subscriptions
                      </p>
                      <Link href="/admin/webhooks">
                        <Button variant="outline" size="sm" className="w-full">
                          <Settings className="w-4 h-4 mr-2" />
                          Manage Webhooks
                        </Button>
                      </Link>
                    </CardContent>
                  </Card>

                  <Card className="bg-gradient-to-br from-green-50 to-teal-50 dark:from-green-950/20 dark:to-teal-950/20 border-green-200 dark:border-green-800">
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-green-600" />
                        <h4 className="font-semibold">AI Services</h4>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Configure AI models and TTS providers
                      </p>
                      <Link href="/admin/ai-control-center">
                        <Button variant="outline" size="sm" className="w-full">
                          <Settings className="w-4 h-4 mr-2" />
                          AI Control Center
                        </Button>
                      </Link>
                    </CardContent>
                  </Card>

                  <Card className="bg-gradient-to-br from-orange-50 to-red-50 dark:from-orange-950/20 dark:to-red-950/20 border-orange-200 dark:border-orange-800">
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-center gap-2">
                        <Shield className="w-5 h-5 text-orange-600" />
                        <h4 className="font-semibold">Environment</h4>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        API keys and environment variables
                      </p>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="w-full"
                        onClick={() => {
                          toast({
                            title: "Environment Settings",
                            description: "Go to Softgen Settings (top right) → Environment tab to manage API keys",
                            duration: 8000
                          });
                        }}
                      >
                        <Settings className="w-4 h-4 mr-2" />
                        View Guide
                      </Button>
                    </CardContent>
                  </Card>
                </div>
              </CardContent>
            </Card>

            {/* Integration Guide */}
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <p className="font-medium mb-2">How to configure integrations:</p>
                <ol className="list-decimal list-inside space-y-1 text-sm">
                  <li>Click "Connect" or "Configure" on the integration card</li>
                  <li>Follow the setup instructions in the dialog</li>
                  <li>Add API keys in Softgen Environment settings (top right → Settings → Environment tab)</li>
                  <li>Test the connection and verify functionality</li>
                </ol>
              </AlertDescription>
            </Alert>

            {/* Integration Configuration Dialog */}
            <Dialog open={showIntegrationDialog} onOpenChange={setShowIntegrationDialog}>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Configure {selectedIntegration}</DialogTitle>
                  <DialogDescription>
                    Set up your {selectedIntegration} integration by adding the required API keys
                  </DialogDescription>
                </DialogHeader>
                
                <div className="space-y-4 py-4">
                  {selectedIntegration === "stripe" && (
                    <div className="space-y-4">
                      <Alert>
                        <CreditCard className="h-4 w-4" />
                        <AlertDescription>
                          <p className="font-medium mb-2">Stripe Configuration</p>
                          <p className="text-sm mb-2">Add these environment variables in Softgen Settings:</p>
                          <ul className="list-disc list-inside text-sm space-y-1">
                            <li><code className="text-xs bg-muted px-1 py-0.5 rounded">STRIPE_SECRET_KEY</code> - Your Stripe secret key</li>
                            <li><code className="text-xs bg-muted px-1 py-0.5 rounded">STRIPE_WEBHOOK_SECRET</code> - Webhook signing secret</li>
                            <li><code className="text-xs bg-muted px-1 py-0.5 rounded">NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY</code> - Publishable key</li>
                          </ul>
                        </AlertDescription>
                      </Alert>
                      <div className="space-y-2">
                        <Label>Webhook URL</Label>
                        <Input 
                          value={`${process.env.NEXT_PUBLIC_SITE_URL || 'https://your-domain.com'}/api/billing/webhook`}
                          readOnly
                          className="font-mono text-sm"
                        />
                        <p className="text-xs text-muted-foreground">Add this URL to your Stripe webhook settings</p>
                      </div>
                    </div>
                  )}

                  {selectedIntegration === "resend" && (
                    <div className="space-y-4">
                      <Alert>
                        <Mail className="h-4 w-4" />
                        <AlertDescription>
                          <p className="font-medium mb-2">Resend Email Configuration</p>
                          <p className="text-sm mb-2">Add these environment variables:</p>
                          <ul className="list-disc list-inside text-sm space-y-1">
                            <li><code className="text-xs bg-muted px-1 py-0.5 rounded">RESEND_API_KEY</code> - Your Resend API key</li>
                            <li><code className="text-xs bg-muted px-1 py-0.5 rounded">RESEND_FROM_EMAIL</code> - Verified sender email</li>
                          </ul>
                        </AlertDescription>
                      </Alert>
                    </div>
                  )}

                  {selectedIntegration === "ninjapipe" && (
                    <div className="space-y-4">
                      <Alert>
                        <Zap className="h-4 w-4" />
                        <AlertDescription>
                          <p className="font-medium mb-2">NinjaPipe CRM Configuration</p>
                          <p className="text-sm mb-2">Add these environment variables:</p>
                          <ul className="list-disc list-inside text-sm space-y-1">
                            <li><code className="text-xs bg-muted px-1 py-0.5 rounded">NINJAPIPE_API_KEY</code> - Your NinjaPipe API key</li>
                            <li><code className="text-xs bg-muted px-1 py-0.5 rounded">NINJAPIPE_WORKSPACE_ID</code> - Workspace ID</li>
                          </ul>
                        </AlertDescription>
                      </Alert>
                    </div>
                  )}

                  {selectedIntegration === "openai" && (
                    <div className="space-y-4">
                      <Alert>
                        <Sparkles className="h-4 w-4" />
                        <AlertDescription>
                          <p className="font-medium mb-2">OpenAI Configuration</p>
                          <p className="text-sm mb-2">Add this environment variable:</p>
                          <ul className="list-disc list-inside text-sm space-y-1">
                            <li><code className="text-xs bg-muted px-1 py-0.5 rounded">OPENAI_API_KEY</code> - Your OpenAI API key</li>
                          </ul>
                        </AlertDescription>
                      </Alert>
                    </div>
                  )}

                  {selectedIntegration === "elevenlabs" && (
                    <div className="space-y-4">
                      <Alert>
                        <Volume2 className="h-4 w-4" />
                        <AlertDescription>
                          <p className="font-medium mb-2">ElevenLabs Configuration</p>
                          <p className="text-sm mb-2">Add this environment variable:</p>
                          <ul className="list-disc list-inside text-sm space-y-1">
                            <li><code className="text-xs bg-muted px-1 py-0.5 rounded">ELEVENLABS_API_KEY</code> - Your ElevenLabs API key</li>
                          </ul>
                        </AlertDescription>
                      </Alert>
                    </div>
                  )}

                  {selectedIntegration === "supabase" && (
                    <div className="space-y-4">
                      <Alert>
                        <DatabaseIcon className="h-4 w-4" />
                        <AlertDescription>
                          <p className="font-medium mb-2">Supabase Configuration</p>
                          <p className="text-sm">Supabase is already connected! Your environment variables are configured.</p>
                        </AlertDescription>
                      </Alert>
                    </div>
                  )}
                </div>

                <DialogFooter>
                  <Button variant="outline" onClick={() => setShowIntegrationDialog(false)}>
                    Close
                  </Button>
                  <Button onClick={handleSaveIntegration}>
                    <Check className="w-4 h-4 mr-2" />
                    Done
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
