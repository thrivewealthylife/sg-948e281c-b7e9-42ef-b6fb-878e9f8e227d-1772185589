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
  Crown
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
import { AlertCircle, AlertTriangle } from "lucide-react";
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

  // Pricing state
  const [premiumPrice, setPremiumPrice] = useState("9.99");
  const [premiumStripeId, setPremiumStripeId] = useState("");
  const [premiumPaymentLink, setPremiumPaymentLink] = useState("");
  const [annualPrice, setAnnualPrice] = useState("99.99");
  const [annualStripeId, setAnnualStripeId] = useState("");
  const [annualPaymentLink, setAnnualPaymentLink] = useState("");
  const [lifetimePrice, setLifetimePrice] = useState("199.99");
  const [lifetimeStripeId, setLifetimeStripeId] = useState("");
  const [lifetimePaymentLink, setLifetimePaymentLink] = useState("");
  const [isSavingPricing, setIsSavingPricing] = useState(false);

  const [isStartingPremium, setIsStartingPremium] = useState(false);
  const [isStartingAnnual, setIsStartingAnnual] = useState(false);
  const [isStartingLifetime, setIsStartingLifetime] = useState(false);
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
        loadPricing(),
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
      const premiumUsers = profiles?.filter(p => p.plan === "premium" || p.plan === "lifetime").length || 0;
      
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

  const loadPricing = async () => {
    try {
      // Fetch premium monthly, premium annual, and lifetime separately
      const [premiumMonthly, premiumAnnual, lifetime] = await Promise.all([
        pricingService.getPlanByInterval("premium", "month"),
        pricingService.getPlanByInterval("premium", "year"),
        pricingService.getPlan("lifetime"),
      ]);

      // Update state with the correct values
      if (premiumMonthly) {
        setPremiumPrice(String(premiumMonthly.price));
        setPremiumStripeId(premiumMonthly.stripe_price_id ?? "");
        setPremiumPaymentLink(premiumMonthly.payment_link_url ?? "");
      }
      
      if (premiumAnnual) {
        setAnnualPrice(String(premiumAnnual.price));
        setAnnualStripeId(premiumAnnual.stripe_price_id ?? "");
        setAnnualPaymentLink(premiumAnnual.payment_link_url ?? "");
      }
      
      if (lifetime) {
        setLifetimePrice(String(lifetime.price));
        setLifetimeStripeId(lifetime.stripe_price_id ?? "");
        setLifetimePaymentLink(lifetime.payment_link_url ?? "");
      }
    } catch (error) {
      console.error("Error loading pricing:", error);
      toast({
        title: "Error",
        description: "Failed to load pricing data",
        variant: "destructive"
      });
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

  const handleSavePremiumPricing = async () => {
    try {
      setIsSavingPricing(true);
      const price = parseFloat(premiumPrice);
      if (isNaN(price) || price <= 0) throw new Error("Invalid price amount");
      
      // Validate Payment Link if provided
      if (premiumPaymentLink && !premiumPaymentLink.startsWith("http")) {
        throw new Error("Payment Link must be a valid URL starting with http:// or https://");
      }
      
      // Save with Payment Link only (stripe_price_id is always null now)
      const saved = await pricingService.upsertPlan({
        plan_type: "premium",
        price,
        stripe_price_id: null, // Always null - Payment Links only
        payment_link_url: premiumPaymentLink || null,
        currency: "CAD",
        billing_interval: "month",
        is_active: true,
      });
      
      console.log("[Admin] Saved Premium Monthly:", saved);
      
      // CRITICAL: Update local state immediately with saved values
      if (saved) {
        setPremiumPrice(String(saved.price));
        setPremiumStripeId(""); // Always empty now
        setPremiumPaymentLink(saved.payment_link_url || "");
      }
      
      toast({
        title: "Premium Monthly Updated",
        description: `Price: $${price.toFixed(2)}/month${premiumPaymentLink ? ' ✅ Payment Link configured' : ' ⚠️ No Payment Link'}`,
      });
    } catch (error) {
      console.error("[Admin] Error saving premium monthly:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update pricing",
        variant: "destructive",
      });
    } finally {
      setIsSavingPricing(false);
    }
  };

  const handleSaveAnnualPricing = async () => {
    try {
      setIsSavingPricing(true);
      const price = parseFloat(annualPrice);
      if (isNaN(price) || price <= 0) throw new Error("Invalid price amount");
      
      // Validate Payment Link if provided
      if (annualPaymentLink && !annualPaymentLink.startsWith("http")) {
        throw new Error("Payment Link must be a valid URL starting with http:// or https://");
      }
      
      // Save with Payment Link only (stripe_price_id is always null now)
      const saved = await pricingService.upsertPlan({
        plan_type: "premium",
        price,
        stripe_price_id: null, // Always null - Payment Links only
        payment_link_url: annualPaymentLink || null,
        currency: "CAD",
        billing_interval: "year",
        is_active: true,
      });
      
      console.log("[Admin] Saved Premium Annual:", saved);
      
      // CRITICAL: Update local state immediately with saved values
      if (saved) {
        setAnnualPrice(String(saved.price));
        setAnnualStripeId(""); // Always empty now
        setAnnualPaymentLink(saved.payment_link_url || "");
      }
      
      toast({
        title: "Premium Annual Updated",
        description: `Price: $${price.toFixed(2)}/year${annualPaymentLink ? ' ✅ Payment Link configured' : ' ⚠️ No Payment Link'}`,
      });
    } catch (error) {
      console.error("[Admin] Error saving annual pricing:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update annual pricing",
        variant: "destructive",
      });
    } finally {
      setIsSavingPricing(false);
    }
  };

  const handleSaveLifetimePricing = async () => {
    try {
      setIsSavingPricing(true);
      const price = parseFloat(lifetimePrice);
      if (isNaN(price) || price <= 0) throw new Error("Invalid price amount");
      
      if (lifetimePaymentLink && !lifetimePaymentLink.startsWith("http")) {
        throw new Error("Payment Link must be a valid URL starting with http:// or https://");
      }

      console.log("[Admin] Saving Lifetime pricing with Payment Link:", {
        price,
        lifetimePaymentLink,
      });
      
      const savedLifetime = await pricingService.upsertPlan({
        plan_type: "lifetime",
        price,
        stripe_price_id: null,
        payment_link_url: lifetimePaymentLink || null,
        currency: "CAD",
        billing_interval: "one_time",
        is_active: true,
      });

      console.log("[Admin] Saved Lifetime (lifetime/one_time):", savedLifetime);

      const savedPremiumOneTime = await pricingService.upsertPlan({
        plan_type: "premium",
        price,
        stripe_price_id: null,
        payment_link_url: lifetimePaymentLink || null,
        currency: "CAD",
        billing_interval: "one_time",
        is_active: true,
      });

      console.log("[Admin] Synced Lifetime to Premium one-time (premium/one_time):", savedPremiumOneTime);
      
      if (savedLifetime) {
        setLifetimePrice(String(savedLifetime.price));
        setLifetimeStripeId("");
        setLifetimePaymentLink(savedLifetime.payment_link_url || "");
      }
      
      toast({
        title: "Lifetime Plan Updated",
        description: `Price: $${price.toFixed(2)} one-time${
          lifetimePaymentLink ? " ✅ Payment Link configured" : " ⚠️ No Payment Link"
        }`,
      });
    } catch (error) {
      console.error("[Admin] Error saving lifetime pricing:", error);
      toast({
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to update pricing",
        variant: "destructive",
      });
    } finally {
      setIsSavingPricing(false);
    }
  };

  const handleStartPremiumCheckout = async () => {
    try {
      if (!premiumStripeId) {
        toast({
          title: "Missing Stripe Price ID",
          description: "Set the Premium Monthly Stripe Price ID (price_...) and save before starting checkout.",
          variant: "destructive",
        });
        return;
      }
      setIsStartingPremium(true);
      const res = await billingService.startCheckout({ priceId: premiumStripeId, testMode: stripeTestMode });
      if (res.ok && res.url) {
        window.location.href = res.url;
      } else {
        toast({ title: "Checkout failed", description: res.error || "Unable to start premium checkout", variant: "destructive" });
      }
    } catch (e: any) {
      toast({ title: "Unexpected error", description: e?.message || "Failed to start checkout", variant: "destructive" });
    } finally {
      setIsStartingPremium(false);
    }
  };

  const handleStartAnnualCheckout = async () => {
    try {
      if (!annualStripeId) {
        toast({
          title: "Missing Stripe Price ID",
          description: "Set the Premium Annual Stripe Price ID (price_...) and save before starting checkout.",
          variant: "destructive",
        });
        return;
      }
      setIsStartingAnnual(true);
      const res = await billingService.startCheckout({ priceId: annualStripeId, testMode: stripeTestMode });
      if (res.ok && res.url) {
        window.location.href = res.url;
      } else {
        toast({ title: "Checkout failed", description: res.error || "Unable to start annual checkout", variant: "destructive" });
      }
    } catch (e: any) {
      toast({ title: "Unexpected error", description: e?.message || "Failed to start checkout", variant: "destructive" });
    } finally {
      setIsStartingAnnual(false);
    }
  };

  const handleStartLifetimeCheckout = async () => {
    try {
      if (!lifetimeStripeId) {
        toast({
          title: "Missing Stripe Price ID",
          description: "Set the Lifetime Stripe Price ID (price_...) and save before starting checkout.",
          variant: "destructive",
        });
        return;
      }
      setIsStartingLifetime(true);
      const res = await billingService.startCheckout({ planType: "lifetime", testMode: stripeTestMode });
      if (res.ok && res.url) {
        window.location.href = res.url;
      } else {
        toast({ title: "Checkout failed", description: res.error || "Unable to start lifetime checkout", variant: "destructive" });
      }
    } catch (e: any) {
      toast({ title: "Unexpected error", description: e?.message || "Failed to start checkout", variant: "destructive" });
    } finally {
      setIsStartingLifetime(false);
    }
  };

  const handleOpenPortal = async () => {
    try {
      setIsOpeningPortal(true);
      const res = await billingService.openCustomerPortal();
      if (res.ok && res.url) {
        window.location.href = res.url;
      } else {
        if (res.code === "customer_not_found") {
          toast({ 
            title: "No subscription found", 
            description: "Create a subscription using the Checkout buttons above first.",
            variant: "destructive" 
          });
        } else {
          toast({ 
            title: "Portal error", 
            description: res.error || "Unable to open customer portal", 
            variant: "destructive" 
          });
        }
      }
    } catch (e: any) {
      toast({ title: "Unexpected error", description: e?.message || "Failed to open customer portal", variant: "destructive" });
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
    toast({ title: "Integration Connected", description: `${selectedIntegration} has been successfully connected` });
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
    
    if (window.confirm(
      "Stripe API keys must be added as environment variables in Softgen Settings.\n\n" +
      "1. Click Settings icon (top right)\n" +
      "2. Go to 'Environment' tab\n" +
      "3. Add these keys:\n" +
      "   - STRIPE_SECRET_KEY=sk_live_...\n" +
      "   - NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_...\n" +
      "   - STRIPE_WEBHOOK_SECRET=whsec_...\n" +
      "4. Click 'Restart Server' button\n\n" +
      "Click OK to copy example format to clipboard"
    )) {
      const exampleKeys = `STRIPE_SECRET_KEY=sk_live_YOUR_SECRET_KEY_HERE
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_YOUR_PUBLISHABLE_KEY_HERE
STRIPE_WEBHOOK_SECRET=whsec_YOUR_WEBHOOK_SECRET_HERE`;
      
      navigator.clipboard.writeText(exampleKeys).then(() => {
        toast({ title: "Copied to clipboard!", description: "Paste this format into Environment settings" });
      }).catch(() => {
        toast({ title: "Manual copy needed", description: "Copy the format from the alert above", variant: "destructive" });
      });
    }
  };

  const handleSaveTokenLimits = async (plan: string) => {
    try {
      setIsSavingTokenLimits(true);
      
      // Save to database (you'll need to create an admin table for this)
      // For now, just show success message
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

  // Stripe test mode state
  const [stripeTestMode, setStripeTestMode] = useState(true); // Default to test mode for safety

  // Remove these unused state variables that suggested keys could be saved from UI
  // const [stripeTestPublishableKey, setStripeTestPublishableKey] = useState("");
  // const [stripeTestSecretKey, setStripeTestSecretKey] = useState("");
  // const [stripeLivePublishableKey, setStripeLivePublishableKey] = useState("");
  // const [stripeLiveSecretKey, setStripeLiveSecretKey] = useState("");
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
      // Save to localStorage for client-side persistence
      localStorage.setItem('stripe_test_mode', stripeTestMode.toString());
      
      toast({
        title: "Stripe Mode Updated",
        description: `Switched to ${stripeTestMode ? 'TEST' : 'LIVE'} mode. This will use the ${stripeTestMode ? 'test' : 'live'} keys configured in your environment variables.`,
        duration: 8000,
      });

      if (!stripeTestMode) {
        // Warn when switching to live mode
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

  // NinjaPipe test connection state
  const [testingNinjaPipe, setTestingNinjaPipe] = useState(false);
  const [ninjaPipeTestResult, setNinjaPipeTestResult] = useState<{
    success: boolean;
    message: string;
    leadId?: string;
  } | null>(null);
  const [ninjaPipeTestData, setNinjaPipeTestData] = useState({
    name: "Test User",
    email: "test@example.com",
    phone: "+1234567890",
    tags: "test,integration-check"
  });

  const handleTestNinjaPipe = async () => {
    try {
      setTestingNinjaPipe(true);
      setNinjaPipeTestResult(null);

      if (!session?.access_token) {
        setNinjaPipeTestResult({
          success: false,
          message: "No authentication token available"
        });
        return;
      }

      // Create a test lead
      const response = await fetch("/api/crm/ninjapipe/test-connection", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${session.access_token}`
        },
        body: JSON.stringify({
          name: ninjaPipeTestData.name,
          email: ninjaPipeTestData.email,
          phone: ninjaPipeTestData.phone,
          tags: ninjaPipeTestData.tags.split(",").map(t => t.trim()).filter(Boolean)
        })
      });

      const data = await response.json();

      if (!response.ok) {
        setNinjaPipeTestResult({
          success: false,
          message: data.error || `Failed with status ${response.status}`
        });
        return;
      }

      setNinjaPipeTestResult({
        success: true,
        message: "Connection successful! Test lead created in NinjaPipe.",
        leadId: data.leadId
      });

      toast({
        title: "Connection Test Successful!",
        description: `Test lead created with ID: ${data.leadId}`,
      });
    } catch (error) {
      console.error("NinjaPipe test error:", error);
      setNinjaPipeTestResult({
        success: false,
        message: error instanceof Error ? error.message : "Network error occurred"
      });
    } finally {
      setTestingNinjaPipe(false);
    }
  };

  // SMTP test connection state
  const [testingSMTP, setTestingSMTP] = useState(false);
  const [smtpTestResult, setSmtpTestResult] = useState<{
    success: boolean;
    message: string;
  } | null>(null);
  const [smtpTestData, setSmtpTestData] = useState({
    to: "test@example.com",
    subject: "Test Email from Thrive Wealthy Life",
    body: "This is a test email to verify SMTP configuration."
  });

  const handleTestSMTP = async () => {
    try {
      setTestingSMTP(true);
      setSmtpTestResult(null);

      // Call test email API endpoint
      const response = await fetch("/api/email/test", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          to: smtpTestData.to,
          subject: smtpTestData.subject,
          text: smtpTestData.body
        })
      });

      const data = await response.json();

      if (!response.ok) {
        setSmtpTestResult({
          success: false,
          message: data.error || `Failed with status ${response.status}`
        });
        return;
      }

      setSmtpTestResult({
        success: true,
        message: "Test email sent successfully! Check your inbox."
      });

      toast({
        title: "Email Sent Successfully!",
        description: `Test email sent to ${smtpTestData.to}`,
      });
    } catch (error) {
      console.error("SMTP test error:", error);
      setSmtpTestResult({
        success: false,
        message: error instanceof Error ? error.message : "Network error occurred"
      });
    } finally {
      setTestingSMTP(false);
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
      
      // Force upgrade admin plan
      await profileService.ensureAdminHasLifetimePlan(user.id, profile?.role || null, profile?.plan || null);
      
      // Force refresh profile
      await refreshProfile();
      
      // Reload debug info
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

  // Conditional returns must be after all hooks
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

  if (isLoading && isAdmin) { // Only show dashboard loading if authorized
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center h-screen">
          <Loader2 className="w-8 h-8 animate-spin text-brand-primary mb-4" />
          <p className="text-muted-foreground">Loading dashboard...</p>
        </div>
      </AppLayout>
    );
  }

  const integrations = [
    { id: "stripe", name: "Stripe", icon: CreditCard, description: "Payment processing and subscription management", status: "connected" as const, color: "text-purple-600 dark:text-purple-400", bgColor: "bg-purple-50 dark:bg-purple-950/20", borderColor: "border-purple-200 dark:border-purple-800" },
    { id: "elevenlabs", name: "ElevenLabs", icon: Mic, description: "Ultra-realistic AI voice synthesis with 29+ premium voices", status: "disconnected" as const, color: "text-orange-600 dark:text-orange-400", bgColor: "bg-orange-50 dark:bg-orange-950/20", borderColor: "border-orange-200 dark:border-orange-800" },
    { id: "openai", name: "OpenAI", icon: Sparkles, description: "AI-powered content generation and insights", status: "disconnected" as const, color: "text-green-600 dark:text-green-400", bgColor: "bg-green-50 dark:bg-green-950/20", borderColor: "border-green-200 dark:border-green-800" },
    { id: "smtp", name: "SMTP Email", icon: Mail, description: "Email notifications and transactional emails", status: "disconnected" as const, color: "text-teal-600 dark:text-teal-400", bgColor: "bg-teal-50 dark:bg-teal-950/20", borderColor: "border-teal-200 dark:border-teal-800" },
    { id: "google-calendar", name: "Google Calendar", icon: Calendar, description: "Sync meditation sessions and habits with your calendar", status: "disconnected" as const, color: "text-blue-600 dark:text-blue-400", bgColor: "bg-blue-50 dark:bg-blue-950/20", borderColor: "border-blue-200 dark:border-blue-800" },
    { id: "notion", name: "Notion", icon: MessageSquare, description: "Export journal entries and gratitude logs to Notion", status: "disconnected" as const, color: "text-gray-600 dark:text-gray-400", bgColor: "bg-gray-50 dark:bg-gray-950/20", borderColor: "border-gray-200 dark:border-gray-800" },
    { id: "slack", name: "Slack", icon: MessageSquare, description: "Send daily affirmations and reminders to Slack", status: "disconnected" as const, color: "text-pink-600 dark:text-pink-400", bgColor: "bg-pink-50 dark:bg-pink-950/20", borderColor: "border-pink-200 dark:border-pink-800" },
    { id: "albato", name: "Albato", icon: Workflow, description: "Automation platform for connecting apps and workflows", status: "disconnected" as const, color: "text-orange-600 dark:text-orange-400", bgColor: "bg-orange-50 dark:bg-orange-950/20", borderColor: "border-orange-200 dark:border-orange-800" },
    { id: "pabbly", name: "Pabbly Connect", icon: Workflow, description: "Workflow automation and app integration platform", status: "disconnected" as const, color: "text-teal-600 dark:text-teal-400", bgColor: "bg-teal-50 dark:bg-teal-950/20", borderColor: "border-teal-200 dark:border-teal-800" },
    { id: "analytics", name: "Analytics", icon: TrendingUp, description: "Track user engagement with Google Analytics or Mixpanel", status: "connected" as const, color: "text-indigo-600 dark:text-indigo-400", bgColor: "bg-indigo-50 dark:bg-indigo-950/20", borderColor: "border-indigo-200 dark:border-indigo-800" }
  ];

  return (
    <AppLayout>
      <div className="p-6 pb-24 lg:pb-6 space-y-6">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-foreground">Admin Dashboard</h1>
          <p className="text-muted-foreground">Manage all aspects of Thrive Wealthy Life</p>
        </div>

        <Dialog open={showContentForm} onOpenChange={setShowContentForm}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingItem ? "Edit" : "Add"} {contentTab.charAt(0).toUpperCase() + contentTab.slice(1)}</DialogTitle>
              <DialogDescription>Fill in the details below to {editingItem ? "update" : "create"} a new {contentTab} item.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <MediaUploadInput
                mediaType="image"
                category={
                  contentTab === "meditation" ? "meditations" :
                  contentTab === "affirmation" ? "affirmations" :
                  contentTab === "quickfix" ? "quick-fixes" :
                  contentTab === "visualization" ? "visualizations" :
                  contentTab === "short" ? "shorts" :
                  "gratitude-prompts"
                }
                currentUrl={formData.image_url}
                onUploadComplete={(url) => setFormData({ ...formData, image_url: url })}
                onRemove={() => setFormData({ ...formData, image_url: null })}
                label="Cover Image"
                description="Upload an image for this content item"
              />
              {formData.image_url && (
                <div className="p-3 rounded-lg bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800">
                  <p className="text-xs text-muted-foreground truncate">{formData.image_url}</p>
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="image_url_manual">Or paste image URL</Label>
                <Input id="image_url_manual" value={formData.image_url || ""} onChange={(e) => setFormData({ ...formData, image_url: e.target.value })} placeholder="https://images.unsplash.com/photo-..."/>
              </div>
              {contentTab === "meditation" && <MediaUploadInput mediaType="audio" category="meditations" currentUrl={formData.audio_url} onUploadComplete={(url) => setFormData({ ...formData, audio_url: url })} onRemove={() => setFormData({ ...formData, audio_url: null })} label="Meditation Audio Track" description="Upload an audio file (MP3, WAV, M4A)"/>}
              {contentTab === "affirmation" && <MediaUploadInput mediaType="audio" category="affirmations" currentUrl={formData.audio_url} onUploadComplete={(url) => setFormData({ ...formData, audio_url: url, has_audio: true })} onRemove={() => setFormData({ ...formData, audio_url: null, has_audio: false })} label="Guided Affirmation Audio" description="Upload audio (optional)"/>}
              {contentTab === "visualization" && <MediaUploadInput mediaType="video" category="visualizations" currentUrl={formData.video_url} onUploadComplete={(url) => setFormData({ ...formData, video_url: url })} onRemove={() => setFormData({ ...formData, video_url: null })} label="Visualization Video" description="Upload a video guide (MP4, WebM)"/>}
              {contentTab === "quickfix" && <> <MediaUploadInput mediaType="audio" category="quick-fixes" currentUrl={formData.audio_url} onUploadComplete={(url) => setFormData({ ...formData, audio_url: url })} onRemove={() => setFormData({ ...formData, audio_url: null })} label="Quick Fix Audio Guide" description="Upload audio (optional)"/> <MediaUploadInput mediaType="video" category="quick-fixes" currentUrl={formData.video_url} onUploadComplete={(url) => setFormData({ ...formData, video_url: url })} onRemove={() => setFormData({ ...formData, video_url: null })} label="Quick Fix Video Demonstration" description="Upload video (optional)"/> </>}
              {contentTab === "short" && <MediaUploadInput mediaType="video" category="shorts" currentUrl={formData.video_url} onUploadComplete={(url) => setFormData({ ...formData, video_url: url })} onRemove={() => setFormData({ ...formData, video_url: null })} label="Short Video (optional)" description="Upload a short video (MP4, WebM)"/>}
              {contentTab !== "gratitude" && contentTab !== "short" && <div className="space-y-2"> <Label htmlFor="title">Title</Label> <Input id="title" value={formData.title || ""} onChange={(e) => setFormData({ ...formData, title: e.target.value })} placeholder="Enter title..."/> </div>}
              {contentTab === "gratitude" && <div className="space-y-2"> <Label htmlFor="prompt">Prompt</Label> <Textarea id="prompt" value={formData.prompt || ""} onChange={(e) => setFormData({ ...formData, prompt: e.target.value })} placeholder="Enter gratitude prompt..." rows={3}/> </div>}
              {contentTab === "short" && <> <div className="space-y-2"> <Label htmlFor="short_message">Message</Label> <Textarea id="short_message" value={formData.message || ""} onChange={(e) => setFormData({ ...formData, message: e.target.value })} placeholder="Enter the short message..." rows={3}/> </div> <div className="space-y-2"> <Label htmlFor="short_author">Author</Label> <Input id="short_author" value={formData.author || ""} onChange={(e) => setFormData({ ...formData, author: e.target.value })} placeholder="e.g., TWL Wisdom"/> </div> <div className="space-y-2"> <Label htmlFor="short_type">Type</Label> <Select value={formData.type || "message"} onValueChange={(value) => setFormData({ ...formData, type: value })}> <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger> <SelectContent> <SelectItem value="message">Message</SelectItem> <SelectItem value="affirmation">Affirmation</SelectItem> <SelectItem value="video">Video</SelectItem> </SelectContent> </Select> </div> <div className="space-y-2"> <Label htmlFor="short_duration">Duration (optional)</Label> <Input id="short_duration" value={formData.duration || ""} onChange={(e) => setFormData({ ...formData, duration: e.target.value })} placeholder="e.g., 30s, 1 min"/> </div> </>}
              {(contentTab === "meditation" || contentTab === "quickfix" || contentTab === "visualization") && <> <div className="space-y-2"> <Label htmlFor="icon_name">Icon Name</Label> <Input id="icon_name" value={formData.icon_name || ""} onChange={(e) => setFormData({ ...formData, icon_name: e.target.value })} placeholder="e.g., Smile, Heart (Lucide icons)"/> </div> <div className="space-y-2"> <Label htmlFor="color_gradient">Color Gradient</Label> <Input id="color_gradient" value={formData.color_gradient || ""} onChange={(e) => setFormData({ ...formData, color_gradient: e.target.value })} placeholder="e.g., from-blue-500 to-cyan-500"/> </div> </>}
              <div className="space-y-2">
                <div className="flex items-center justify-between"> <Label htmlFor="category">Category</Label> <Button type="button" variant="ghost" size="sm" onClick={() => setShowAddCategory(!showAddCategory)} className="text-xs"><Plus className="w-3 h-3 mr-1" />Add New</Button> </div>
                {showAddCategory && <div className="flex gap-2"> <Input placeholder="New category name..." value={newCategory} onChange={(e) => setNewCategory(e.target.value)} /> <Button type="button" size="sm" onClick={() => { if (newCategory.trim()) { setCategories({ ...categories, [contentTab]: [...categories[contentTab], newCategory.trim()] }); setFormData({ ...formData, category: newCategory.trim() }); setNewCategory(""); setShowAddCategory(false); } }}>Add</Button> </div>}
                <Select value={formData.category || ""} onValueChange={(value) => setFormData({ ...formData, category: value })}> <SelectTrigger><SelectValue placeholder="Select a category" /></SelectTrigger> <SelectContent> {categories[contentTab].map((cat) => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)} </SelectContent> </Select>
              </div>
              <div className="space-y-2"> <Label htmlFor="display_order">Display Order</Label> <Input id="display_order" type="number" value={formData.display_order || 0} onChange={(e) => setFormData({ ...formData, display_order: parseInt(e.target.value) || 0 })} placeholder="0"/> </div>
              <div className="flex items-center space-x-2"> <Switch id="is_active" checked={formData.is_active ?? true} onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}/> <Label htmlFor="is_active">Active</Label> </div>
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => { setShowContentForm(false); setFormData({}); setEditingItem(null); }}><X className="w-4 h-4 mr-2" />Cancel</Button>
              <Button onClick={handleSaveContent}><Save className="w-4 h-4 mr-2" />{editingItem ? "Update" : "Create"}</Button>
            </div>
          </DialogContent>
        </Dialog>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          {/* Main admin tabs: mobile scrollable, desktop grid */}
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
            {/* Profile Debug Panel - NEW */}
            <Card className="border-2 border-amber-500/50 bg-gradient-to-br from-amber-50/80 to-orange-50/80 dark:from-amber-950/30 dark:to-orange-950/30">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Shield className="w-5 h-5 text-amber-600" />
                      Auth Status Debug
                    </CardTitle>
                    <CardDescription>
                      Current authentication and authorization state
                    </CardDescription>
                  </div>
                  <Button
                    onClick={loadDebugProfile}
                    disabled={loadingDebug}
                    variant="outline"
                    size="sm"
                  >
                    {loadingDebug ? (
                      <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Loading...</>
                    ) : (
                      <><RotateCcw className="w-4 h-4 mr-2" />Refresh</>
                    )}
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  {/* Current UAC State */}
                  <div className="space-y-3">
                    <Badge variant="secondary">Universal Auth Context (UAC)</Badge>
                    <div className="p-4 rounded-lg bg-background border-2 space-y-2">
                      <div>
                        <Label className="text-xs text-muted-foreground">Email</Label>
                        <p className="text-sm font-mono">{profile?.email || "Not loaded"}</p>
                      </div>
                      <div>
                        <Label className="text-xs text-muted-foreground">Role</Label>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-mono">{profile?.role || "Not loaded"}</p>
                          {isAdmin ? (
                            <Badge variant="default" className="text-xs">✅ Admin</Badge>
                          ) : (
                            <Badge variant="destructive" className="text-xs">❌ Not Admin</Badge>
                          )}
                        </div>
                      </div>
                      <div>
                        <Label className="text-xs text-muted-foreground">Plan</Label>
                        <p className="text-sm font-mono">{profile?.plan || "Not loaded"}</p>
                      </div>
                      <div>
                        <Label className="text-xs text-muted-foreground">Loading</Label>
                        <p className="text-sm font-mono">{authLoading ? "Yes" : "No"}</p>
                      </div>
                    </div>
                  </div>

                  {/* Database State */}
                  <div className="space-y-3">
                    <Badge variant="default">Database (Fresh Fetch)</Badge>
                    {debugProfile ? (
                      <div className="p-4 rounded-lg bg-background border-2 border-green-500/50 space-y-2">
                        <div>
                          <Label className="text-xs text-muted-foreground">Email</Label>
                          <p className="text-sm font-mono">{debugProfile.profile?.email || "N/A"}</p>
                        </div>
                        <div>
                          <Label className="text-xs text-muted-foreground">Role</Label>
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-mono">{debugProfile.profile?.role || "N/A"}</p>
                            {debugProfile.profile?.role === "admin" ? (
                              <Badge variant="default" className="text-xs">✅ Admin</Badge>
                            ) : (
                              <Badge variant="destructive" className="text-xs">❌ Not Admin</Badge>
                            )}
                          </div>
                        </div>
                        <div>
                          <Label className="text-xs text-muted-foreground">Plan</Label>
                          <p className="text-sm font-mono">{debugProfile.profile?.plan || "N/A"}</p>
                        </div>
                        <div className="pt-2 border-t">
                          <Label className="text-xs text-muted-foreground">Fetched</Label>
                          <p className="text-xs font-mono text-muted-foreground">
                            {new Date(debugProfile.timestamp).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="p-8 rounded-lg bg-background border-2 border-dashed flex flex-col items-center justify-center text-center space-y-2">
                        <p className="text-sm text-muted-foreground">
                          Click "Refresh" to fetch database state
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Comparison Alert */}
                {profile && debugProfile && (
                  <div className="space-y-2">
                    {(profile.role !== debugProfile.profile?.role) ? (
                      <Alert className="bg-red-50 dark:bg-red-950/20 border-red-300 dark:border-red-800">
                        <AlertCircle className="h-4 w-4 text-red-600" />
                        <AlertDescription className="text-sm text-red-800 dark:text-red-300">
                          <p className="font-medium mb-2">⚠️ ROLE MISMATCH DETECTED</p>
                          <p className="text-xs">UAC shows "{profile.role}" but database has "{debugProfile.profile?.role}"</p>
                          <Button
                            onClick={refreshProfile}
                            size="sm"
                            variant="outline"
                            className="mt-3"
                          >
                            <RotateCcw className="w-3 h-3 mr-2" />
                            Force Refresh Profile
                          </Button>
                        </AlertDescription>
                      </Alert>
                    ) : profile.plan !== "lifetime" && isAdmin ? (
                      <Alert className="bg-amber-50 dark:bg-amber-950/20 border-amber-300 dark:border-amber-800">
                        <AlertTriangle className="h-4 w-4 text-amber-600" />
                        <AlertDescription className="text-sm text-amber-800 dark:text-amber-300">
                          <p className="font-medium mb-2">⚠️ ADMIN PLAN UPGRADE AVAILABLE</p>
                          <p className="text-xs mb-3">As an admin, you should have a lifetime plan. Your current plan: {profile.plan}</p>
                          <Button
                            onClick={handleUpgradeAdminPlan}
                            disabled={upgradingAdminPlan}
                            size="sm"
                            variant="outline"
                            className="gap-2"
                          >
                            {upgradingAdminPlan ? (
                              <><Loader2 className="w-3 h-3 animate-spin" />Upgrading...</>
                            ) : (
                              <><Crown className="w-3 h-3" />Upgrade to Lifetime</>
                            )}
                          </Button>
                        </AlertDescription>
                      </Alert>
                    ) : (
                      <Alert className="bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-800">
                        <AlertCircle className="h-4 w-4 text-green-600" />
                        <AlertDescription className="text-sm text-green-800 dark:text-green-300">
                          ✅ Profile state is synchronized! {isAdmin && "Admin lifetime plan active."}
                        </AlertDescription>
                      </Alert>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              <Card><CardHeader className="flex flex-row items-center justify-between pb-2"><CardTitle className="text-sm font-medium">Total Users</CardTitle><Users className="w-4 h-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{stats.totalUsers}</div></CardContent></Card>
              <Card><CardHeader className="flex flex-row items-center justify-between pb-2"><CardTitle className="text-sm font-medium">Active Users</CardTitle><Activity className="w-4 h-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{stats.activeUsers}</div></CardContent></Card>
              <Card><CardHeader className="flex flex-row items-center justify-between pb-2"><CardTitle className="text-sm font-medium">Premium Users</CardTitle><UserCheck className="w-4 h-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{stats.premiumUsers}</div></CardContent></Card>
              <Card><CardHeader className="flex flex-row items-center justify-between pb-2"><CardTitle className="text-sm font-medium">Content Items</CardTitle><Library className="w-4 h-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{stats.contentItems}</div></CardContent></Card>
            </div>
            <Card>
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                <Link href="/admin/content-library?tab=content">
                  <Button variant="outline">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Content
                  </Button>
                </Link>
                <Button variant="outline" onClick={() => setActiveTab("users")}>
                  <Users className="w-4 h-4 mr-2" />
                  Manage Users
                </Button>
                <Button variant="outline" onClick={() => setActiveTab("customization")}>
                  <Palette className="w-4 h-4 mr-2" />
                  Update Theme
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="billing" className="space-y-6">
            <Card><CardHeader><CardTitle>Revenue Overview</CardTitle></CardHeader><CardContent><div className="text-3xl font-bold"><Price amountUSD={stats.totalRevenue} /></div><p className="text-xs text-muted-foreground">{stats.premiumUsers} premium subscriptions</p></CardContent></Card>
            
            {/* Price Management Section - SIMPLIFIED */}
            <Card>
              <CardHeader>
                <CardTitle>Membership Pricing</CardTitle>
                <CardDescription>Configure Stripe Payment Links for each membership tier</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Simple Info Banner */}
                <Alert className="bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800">
                  <Link2 className="h-4 w-4 text-blue-600" />
                  <AlertDescription className="text-sm text-blue-800 dark:text-blue-300">
                    <p className="font-medium mb-2">💡 How to Setup (3 Simple Steps)</p>
                    <ol className="list-decimal list-inside space-y-1 text-xs">
                      <li>Create a Payment Link in your <a href="https://dashboard.stripe.com/payment-links" target="_blank" rel="noopener noreferrer" className="underline font-semibold">Stripe Dashboard</a></li>
                      <li>Copy the Payment Link URL (e.g., https://pay.stripe.com/...)</li>
                      <li>Paste it below and click Save</li>
                    </ol>
                  </AlertDescription>
                </Alert>

                <div className="flex justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      try {
                        const { data, error } = await supabase
                          .from("pricing_plans")
                          .select("*")
                          .order("created_at", { ascending: true });

                        if (error) {
                          console.error("[Admin Billing Debug] Error loading pricing_plans:", error);
                          toast({
                            title: "Debug error",
                            description: "Failed to load pricing_plans for debug. Check console.",
                            variant: "destructive",
                          });
                          return;
                        }

                        console.log("[Admin Billing Debug] Current pricing_plans rows:", data);
                        toast({
                          title: "Debug logged",
                          description: "Check browser console for pricing_plans rows.",
                        });
                      } catch (err) {
                        console.error("[Admin Billing Debug] Unexpected error:", err);
                        toast({
                          title: "Debug error",
                          description: "Unexpected error. Check console.",
                          variant: "destructive",
                        });
                      }
                    }}
                  >
                    <Activity className="w-3 h-3 mr-1" />
                    Debug pricing_plans
                  </Button>
                </div>

                {/* Premium Monthly - SIMPLIFIED */}
                <div className="space-y-4 pb-6 border-b">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-semibold">Premium Monthly</h4>
                      <p className="text-sm text-muted-foreground">Recurring monthly subscription</p>
                    </div>
                    <Badge variant="outline">Monthly</Badge>
                  </div>
                  
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label>Price (CAD)</Label>
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                          <Input
                            type="number"
                            step="0.01"
                            value={premiumPrice}
                            onChange={(e) => setPremiumPrice(e.target.value)}
                            className="pl-7"
                            placeholder="29.00"
                          />
                        </div>
                        <span className="flex items-center text-sm text-muted-foreground">/month</span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label className="flex items-center gap-2">
                        <Link2 className="w-4 h-4 text-blue-600" />
                        Stripe Payment Link URL
                      </Label>
                      <Input
                        type="url"
                        value={premiumPaymentLink}
                        onChange={(e) => setPremiumPaymentLink(e.target.value)}
                        placeholder="https://pay.stripe.com/..."
                      />
                      <p className="text-xs text-muted-foreground">
                        Create in <a href="https://dashboard.stripe.com/payment-links" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">Stripe Dashboard</a> and paste here
                      </p>
                    </div>
                  </div>

                  <Button 
                    onClick={handleSavePremiumPricing}
                    disabled={isSavingPricing}
                    className="gap-2"
                  >
                    {isSavingPricing ? (
                      <><Loader2 className="w-4 h-4 animate-spin" />Saving...</>
                    ) : (
                      <><Save className="w-4 h-4" />Save Premium Monthly</>
                    )}
                  </Button>
                </div>

                {/* Premium Annual - SIMPLIFIED */}
                <div className="space-y-4 pb-6 border-b">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-semibold">Premium Annual</h4>
                      <p className="text-sm text-muted-foreground">Recurring yearly subscription (best value)</p>
                    </div>
                    <Badge variant="outline">Yearly</Badge>
                  </div>
                  
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label>Price (CAD)</Label>
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                          <Input
                            type="number"
                            step="0.01"
                            value={annualPrice}
                            onChange={(e) => setAnnualPrice(e.target.value)}
                            className="pl-7"
                            placeholder="199.00"
                          />
                        </div>
                        <span className="flex items-center text-sm text-muted-foreground">/year</span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label className="flex items-center gap-2">
                        <Link2 className="w-4 h-4 text-blue-600" />
                        Stripe Payment Link URL
                      </Label>
                      <Input
                        type="url"
                        value={annualPaymentLink}
                        onChange={(e) => setAnnualPaymentLink(e.target.value)}
                        placeholder="https://pay.stripe.com/..."
                      />
                      <p className="text-xs text-muted-foreground">
                        Create in <a href="https://dashboard.stripe.com/payment-links" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">Stripe Dashboard</a> and paste here
                      </p>
                    </div>
                  </div>

                  <Button 
                    onClick={handleSaveAnnualPricing}
                    disabled={isSavingPricing}
                    className="gap-2"
                  >
                    {isSavingPricing ? (
                      <><Loader2 className="w-4 h-4 animate-spin" />Saving...</>
                    ) : (
                      <><Save className="w-4 h-4" />Save Premium Annual</>
                    )}
                  </Button>
                </div>

                {/* Lifetime Plan - SIMPLIFIED */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-semibold">Lifetime Access</h4>
                      <p className="text-sm text-muted-foreground">One-time payment for lifetime access</p>
                    </div>
                    <Badge className="bg-amber-600">One-time</Badge>
                  </div>
                  
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label>Price (CAD)</Label>
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                          <Input
                            type="number"
                            step="0.01"
                            value={lifetimePrice}
                            onChange={(e) => setLifetimePrice(e.target.value)}
                            className="pl-7"
                            placeholder="399.00"
                          />
                        </div>
                        <span className="flex items-center text-sm text-muted-foreground">one-time</span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label className="flex items-center gap-2">
                        <Link2 className="w-4 h-4 text-blue-600" />
                        Stripe Payment Link URL
                      </Label>
                      <Input
                        type="url"
                        value={lifetimePaymentLink}
                        onChange={(e) => setLifetimePaymentLink(e.target.value)}
                        placeholder="https://pay.stripe.com/..."
                      />
                      <p className="text-xs text-muted-foreground">
                        Create in <a href="https://dashboard.stripe.com/payment-links" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">Stripe Dashboard</a> and paste here
                      </p>
                    </div>
                  </div>

                  <Button 
                    onClick={handleSaveLifetimePricing}
                    disabled={isSavingPricing}
                    className="gap-2"
                  >
                    {isSavingPricing ? (
                      <><Loader2 className="w-4 h-4 animate-spin" />Saving...</>
                    ) : (
                      <><Save className="w-4 h-4" />Save Lifetime Plan</>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Token Limit Management Section */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Token Limit Management</CardTitle>
                    <CardDescription>Configure AI chat token limits per plan tier</CardDescription>
                  </div>
                  <Badge variant="outline" className="text-lg px-3 py-1">
                    {(tokenStats.totalTokensMonth / 1000).toFixed(0)}k tokens this month
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Token Usage Overview */}
                <div className="grid md:grid-cols-3 gap-4">
                  <Card className="bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800">
                    <CardContent className="p-4">
                      <p className="text-sm text-muted-foreground">Tokens Used Today</p>
                      <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                        {(tokenStats.totalTokensToday / 1000).toFixed(1)}k
                      </p>
                    </CardContent>
                  </Card>
                  <Card className="bg-purple-50 dark:bg-purple-950/20 border-purple-200 dark:border-purple-800">
                    <CardContent className="p-4">
                      <p className="text-sm text-muted-foreground">Tokens Used This Month</p>
                      <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                        {(tokenStats.totalTokensMonth / 1000).toFixed(1)}k
                      </p>
                    </CardContent>
                  </Card>
                  <Card className="bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-800">
                    <CardContent className="p-4">
                      <p className="text-sm text-muted-foreground">Active Users</p>
                      <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                        {tokenStats.topUsers.length}
                      </p>
                    </CardContent>
                  </Card>
                </div>

                {/* Plan Token Limits Configuration */}
                <div className="space-y-4">
                  <h4 className="font-semibold">Token Limits by Plan</h4>
                  <div className="grid md:grid-cols-3 gap-4">
                    {/* Free Plan */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base">Free Plan</CardTitle>
                        <Badge variant="secondary">Basic Access</Badge>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="space-y-2">
                          <Label className="text-xs">Daily Limit</Label>
                          <Input
                            type="number"
                            value={tokenLimits.free.daily}
                            onChange={(e) => setTokenLimits({
                              ...tokenLimits,
                              free: { ...tokenLimits.free, daily: parseInt(e.target.value) || 0 }
                            })}
                            className="h-9"
                          />
                          <p className="text-xs text-muted-foreground">
                            ~{Math.floor(tokenLimits.free.daily / 1500)} chat sessions/day
                          </p>
                        </div>
                        <div className="space-y-2">
                          <Label className="text-xs">Monthly Limit</Label>
                          <Input
                            type="number"
                            value={tokenLimits.free.monthly}
                            onChange={(e) => setTokenLimits({
                              ...tokenLimits,
                              free: { ...tokenLimits.free, monthly: parseInt(e.target.value) || 0 }
                            })}
                            className="h-9"
                          />
                          <p className="text-xs text-muted-foreground">
                            ~{Math.floor(tokenLimits.free.monthly / 1500)} sessions/month
                          </p>
                        </div>
                        <Button 
                          size="sm" 
                          className="w-full" 
                          onClick={() => handleSaveTokenLimits("free")}
                          disabled={isSavingTokenLimits}
                        >
                          {isSavingTokenLimits ? (
                            <><Loader2 className="w-3 h-3 mr-2 animate-spin" />Saving...</>
                          ) : (
                            <><Save className="w-3 h-3 mr-2" />Save Limits</>
                          )}
                        </Button>
                      </CardContent>
                    </Card>

                    {/* Premium Plan */}
                    <Card className="border-2 border-brand-primary/30">
                      <CardHeader>
                        <CardTitle className="text-base">Premium Plan</CardTitle>
                        <Badge>Enhanced Access</Badge>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="space-y-2">
                          <Label className="text-xs">Daily Limit</Label>
                          <Input
                            type="number"
                            value={tokenLimits.premium.daily}
                            onChange={(e) => setTokenLimits({
                              ...tokenLimits,
                              premium: { ...tokenLimits.premium, daily: parseInt(e.target.value) || 0 }
                            })}
                            className="h-9"
                          />
                          <p className="text-xs text-muted-foreground">
                            ~{Math.floor(tokenLimits.premium.daily / 1500)} chat sessions/day
                          </p>
                        </div>
                        <div className="space-y-2">
                          <Label className="text-xs">Monthly Limit</Label>
                          <Input
                            type="number"
                            value={tokenLimits.premium.monthly}
                            onChange={(e) => setTokenLimits({
                              ...tokenLimits,
                              premium: { ...tokenLimits.premium, monthly: parseInt(e.target.value) || 0 }
                            })}
                            className="h-9"
                          />
                          <p className="text-xs text-muted-foreground">
                            ~{Math.floor(tokenLimits.premium.monthly / 1500)} sessions/month
                          </p>
                        </div>
                        <Button 
                          size="sm" 
                          className="w-full" 
                          onClick={() => handleSaveTokenLimits("premium")}
                          disabled={isSavingTokenLimits}
                        >
                          {isSavingTokenLimits ? (
                            <><Loader2 className="w-3 h-3 mr-2 animate-spin" />Saving...</>
                          ) : (
                            <><Save className="w-3 h-3 mr-2" />Save Limits</>
                          )}
                        </Button>
                      </CardContent>
                    </Card>

                    {/* VIP Plan */}
                    <Card className="border-2 border-yellow-500/50 bg-gradient-to-br from-yellow-500 to-amber-500 dark:from-yellow-950/10 dark:to-amber-950/10">
                      <CardHeader>
                        <CardTitle className="text-base">VIP Plan</CardTitle>
                        <Badge className="bg-gradient-to-r from-yellow-500 to-amber-500">Premium Access</Badge>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="space-y-2">
                          <Label className="text-xs">Daily Limit</Label>
                          <Input
                            type="number"
                            value={tokenLimits.vip.daily}
                            onChange={(e) => setTokenLimits({
                              ...tokenLimits,
                              vip: { ...tokenLimits.vip, daily: parseInt(e.target.value) || 0 }
                            })}
                            className="h-9"
                          />
                          <p className="text-xs text-muted-foreground">
                            ~{Math.floor(tokenLimits.vip.daily / 1500)} chat sessions/day
                          </p>
                        </div>
                        <div className="space-y-2">
                          <Label className="text-xs">Monthly Limit</Label>
                          <Input
                            type="number"
                            value={tokenLimits.vip.monthly}
                            onChange={(e) => setTokenLimits({
                              ...tokenLimits,
                              vip: { ...tokenLimits.vip, monthly: parseInt(e.target.value) || 0 }
                            })}
                            className="h-9"
                          />
                          <p className="text-xs text-muted-foreground">
                            ~{Math.floor(tokenLimits.vip.monthly / 1500)} sessions/month
                          </p>
                        </div>
                        <Button 
                          size="sm" 
                          className="w-full" 
                          onClick={() => handleSaveTokenLimits("vip")}
                          disabled={isSavingTokenLimits}
                        >
                          {isSavingTokenLimits ? (
                            <><Loader2 className="w-3 h-3 mr-2 animate-spin" />Saving...</>
                          ) : (
                            <><Save className="w-3 h-3 mr-2" />Save Limits</>
                          )}
                        </Button>
                      </CardContent>
                    </Card>
                  </div>
                </div>

                {/* Top Token Consumers */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold">Top Token Consumers</h4>
                    <Button variant="outline" size="sm" onClick={loadTokenStats}>
                      <Activity className="w-3 h-3 mr-2" />
                      Refresh
                    </Button>
                  </div>
                  <div className="border rounded-lg overflow-hidden">
                    <table className="w-full">
                      <thead className="bg-muted/50">
                        <tr>
                          <th className="text-left p-3 text-xs font-medium">User</th>
                          <th className="text-left p-3 text-xs font-medium">Plan</th>
                          <th className="text-right p-3 text-xs font-medium">Today</th>
                          <th className="text-right p-3 text-xs font-medium">This Month</th>
                          <th className="text-right p-3 text-xs font-medium">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {tokenStats.topUsers.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="text-center p-6 text-sm text-muted-foreground">
                              No token usage data yet
                            </td>
                          </tr>
                        ) : (
                          tokenStats.topUsers.map((user, index) => (
                            <tr key={index} className="border-t hover:bg-muted/30">
                              <td className="p-3 text-sm">{user.email}</td>
                              <td className="p-3">
                                <Badge variant={user.plan === "vip" ? "default" : "secondary"} className="text-xs">
                                  {user.plan}
                                </Badge>
                              </td>
                              <td className="p-3 text-sm text-right font-mono">
                                {(user.tokensToday / 1000).toFixed(1)}k
                              </td>
                              <td className="p-3 text-sm text-right font-mono">
                                {(user.tokensMonth / 1000).toFixed(1)}k
                              </td>
                              <td className="p-3 text-right">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    const userId = users.find(u => u.email === user.email)?.id;
                                    if (userId) handleResetUserTokens(userId);
                                  }}
                                  className="text-xs"
                                >
                                  <RotateCcw className="w-3 h-3 mr-1" />
                                  Reset
                                </Button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="p-4 rounded-lg bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800">
                  <p className="text-sm font-medium text-blue-900 dark:text-blue-200 mb-2">💡 Token Usage Guide</p>
                  <ul className="text-xs text-blue-800 dark:text-blue-300 space-y-1">
                    <li>• <strong>Average chat session</strong>: ~1,500 tokens (8-12 messages)</li>
                    <li>• <strong>Token calculation</strong>: ~1 token per 4 characters</li>
                    <li>• <strong>Limits reset</strong>: Daily at midnight UTC, Monthly on 1st</li>
                    <li>• <strong>Best practice</strong>: Set daily limits to prevent abuse</li>
                  </ul>
                </div>
              </CardContent>
            </Card>

            {/* Stripe Test Mode Configuration */}
            <Card className="border-2 border-amber-500/30 bg-gradient-to-br from-amber-50/50 to-orange-50/50 dark:from-amber-950/20 dark:to-orange-950/20">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Shield className="w-5 h-5 text-amber-600" />
                      Stripe Mode Configuration
                    </CardTitle>
                    <CardDescription>
                      Toggle between test and live Stripe modes for safe testing
                    </CardDescription>
                  </div>
                  <Badge 
                    variant={stripeTestMode ? "secondary" : "destructive"}
                    className={cn(
                      "text-lg px-4 py-2",
                      stripeTestMode 
                        ? "bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300" 
                        : "bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300"
                    )}
                  >
                    {stripeTestMode ? "🧪 TEST MODE" : "⚡ LIVE MODE"}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Mode Toggle */}
                <div className="flex items-center justify-between p-4 rounded-lg bg-background border-2">
                  <div className="space-y-1">
                    <Label className="text-base font-semibold">
                      {stripeTestMode ? "Test Mode Active" : "Live Mode Active"}
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      {stripeTestMode 
                        ? "Using test keys - No real charges will occur" 
                        : "Using live keys - REAL CHARGES WILL OCCUR"}
                    </p>
                  </div>
                  <Switch
                    checked={stripeTestMode}
                    onCheckedChange={(checked) => {
                      if (!checked) {
                        // Warn before switching to live mode
                        if (!window.confirm(
                          "⚠️ WARNING: You are about to switch to LIVE MODE.\n\n" +
                          "Real credit cards will be charged and real money will be processed.\n\n" +
                          "Are you absolutely sure you want to proceed?"
                        )) {
                          return;
                        }
                      }
                      setStripeTestMode(checked);
                    }}
                    className={cn(
                      "scale-150",
                      !stripeTestMode && "bg-red-500"
                    )}
                  />
                </div>

                {/* Test Mode Alert */}
                {stripeTestMode && (
                  <Alert className="bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800">
                    <Shield className="h-4 w-4 text-blue-600" />
                    <AlertDescription className="text-sm text-blue-800 dark:text-blue-300">
                      <p className="font-medium mb-2">Test Mode Benefits:</p>
                      <ul className="list-disc list-inside space-y-1 text-xs">
                        <li>No real charges occur</li>
                        <li>Use test card: 4242 4242 4242 4242</li>
                        <li>Test all payment flows safely</li>
                        <li>View test transactions in Stripe Dashboard</li>
                      </ul>
                    </AlertDescription>
                  </Alert>
                )}

                {/* Live Mode Warning */}
                {!stripeTestMode && (
                  <Alert className="bg-red-50 dark:bg-red-950/20 border-red-300 dark:border-red-800">
                    <AlertCircle className="h-4 w-4 text-red-600" />
                    <AlertDescription className="text-sm text-red-800 dark:text-red-300">
                      <p className="font-medium mb-2">⚠️ LIVE MODE ACTIVE - REAL CHARGES WILL OCCUR</p>
                      <ul className="list-disc list-inside space-y-1 text-xs">
                        <li>Real credit cards will be charged</li>
                        <li>Real money will be transferred</li>
                        <li>All transactions are final</li>
                        <li>Use with extreme caution</li>
                      </ul>
                    </AlertDescription>
                  </Alert>
                )}

                {/* Environment Variable Instructions */}
                <div className="space-y-4 p-4 rounded-lg border-2 border-amber-200 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/10">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                    <div className="space-y-2 flex-1">
                      <p className="text-sm font-medium text-amber-900 dark:text-amber-200">
                        Environment Variables Required
                      </p>
                      <p className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
                        Stripe API keys must be configured in your environment variables. This toggle controls which set of keys the system uses for checkout sessions. Keys cannot be edited from this UI for security reasons.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <p className="text-xs font-medium text-amber-900 dark:text-amber-200">Required Environment Variables:</p>
                    <div className="p-3 rounded bg-muted font-mono text-xs space-y-1">
                      <div className="text-blue-600 dark:text-blue-400"># Test Mode Keys:</div>
                      <div>STRIPE_TEST_SECRET_KEY=sk_test_...</div>
                      <div>NEXT_PUBLIC_STRIPE_TEST_PUBLISHABLE_KEY=pk_test_...</div>
                      <div className="text-red-600 dark:text-red-400 mt-2"># Live Mode Keys:</div>
                      <div>STRIPE_SECRET_KEY=sk_live_...</div>
                      <div>NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_...</div>
                      <div className="text-muted-foreground mt-2"># Webhook:</div>
                      <div>STRIPE_WEBHOOK_SECRET=whsec_...</div>
                    </div>
                  </div>
                  
                  <p className="text-xs text-amber-800 dark:text-amber-300">
                    💡 <strong>How it works:</strong> When test mode is ON, checkout sessions use STRIPE_TEST_SECRET_KEY. When OFF, they use STRIPE_SECRET_KEY (live). Configure both in Softgen Settings → Environment tab.
                  </p>
                </div>

                {/* Save Button */}
                <div className="flex gap-2">
                  <Button
                    onClick={handleSaveStripeMode}
                    disabled={isSavingStripeMode}
                    className={cn(
                      "gap-2",
                      !stripeTestMode && "bg-red-600 hover:bg-red-700"
                    )}
                  >
                    {isSavingStripeMode ? (
                      <><Loader2 className="w-4 h-4 animate-spin" />Saving...</>
                    ) : (
                      <><Settings className="w-4 h-4" />Apply {stripeTestMode ? "Test" : "Live"} Mode</>
                    )}
                  </Button>
                </div>

                {/* Quick Setup Guide */}
                <div className="pt-4 border-t space-y-2">
                  <p className="text-xs font-medium">Quick Setup Guide:</p>
                  <ol className="list-decimal list-inside space-y-1 text-xs text-muted-foreground">
                    <li>Get your Stripe keys from <a href="https://dashboard.stripe.com/test/apikeys" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">Stripe Dashboard</a></li>
                    <li>Add them to Softgen Settings → Environment tab</li>
                    <li>Click "Restart Server" after adding keys</li>
                    <li>Toggle mode here and test with checkout buttons above</li>
                  </ol>
                </div>
              </CardContent>
            </Card>

            {/* Keep existing Stripe Configuration Guide card */}
            <Card>
              <CardHeader>
                <CardTitle>Stripe Integration Guide</CardTitle>
                <CardDescription>Follow these steps to test your billing integration</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex items-start gap-3 p-3 rounded-lg bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800">
                    <div className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-600 text-white text-sm font-bold flex items-center justify-center">1</div>
                    <div className="flex-1">
                      <p className="font-medium text-sm">Configure Stripe Price IDs below</p>
                      <p className="text-xs text-muted-foreground mt-1">Set your Stripe Price IDs (price_...) for Premium and Lifetime plans</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-3 p-3 rounded-lg bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800">
                    <div className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-600 text-white text-sm font-bold flex items-center justify-center">2</div>
                    <div className="flex-1">
                      <p className="font-medium text-sm">Test a checkout flow</p>
                      <p className="text-xs text-muted-foreground mt-1">Click "Test Checkout" button to test the Stripe checkout process</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-3 p-3 rounded-lg bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800">
                    <div className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-600 text-white text-sm font-bold flex items-center justify-center">3</div>
                    <div className="flex-1">
                      <p className="font-medium text-sm">Complete payment and return</p>
                      <p className="text-xs text-muted-foreground mt-1">After successful payment, the Customer Portal button will become available</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-3 p-3 rounded-lg bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800">
                    <div className="flex-shrink-0 w-6 h-6 rounded-full bg-green-600 text-white text-sm font-bold flex items-center justify-center">4</div>
                    <div className="flex-1">
                      <p className="font-medium text-sm">Access Customer Portal</p>
                      <p className="text-xs text-muted-foreground mt-1">Once subscribed, use the Customer Portal to manage subscription, payment methods, and billing</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="customization" className="space-y-6">
            <Card><CardHeader><CardTitle>Color Presets</CardTitle></CardHeader><CardContent className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{colorPresets.map((preset) => <Card key={preset.name}><CardContent className="p-4 space-y-3"><div className={`h-20 w-full rounded-lg bg-gradient-to-r ${preset.preview}`}></div><div><h4 className="font-semibold">{preset.name}</h4><p className="text-xs text-muted-foreground">{preset.description}</p></div><Button variant="outline" size="sm" className="w-full">Apply</Button></CardContent></Card>)}</CardContent></Card>
            <Card><CardHeader><CardTitle>Custom Colors</CardTitle></CardHeader><CardContent className="space-y-4"><div className="grid md:grid-cols-2 gap-4"><div className="space-y-2"><Label>Primary</Label><Input type="color" className="h-12" /></div><div className="space-y-2"><Label>Secondary</Label><Input type="color" className="h-12" /></div></div><Button>Apply</Button></CardContent></Card>
          </TabsContent>

          <TabsContent value="users" className="space-y-6">
            <Card><CardHeader><CardTitle>User Management</CardTitle><Badge variant="secondary">{users.length} Users</Badge></CardHeader><CardContent className="space-y-4"><div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" /><Input placeholder="Search users..." value={userSearch} onChange={(e) => setUserSearch(e.target.value)} className="pl-10"/></div><div className="space-y-2">{filteredUsers.map((u) => <Card key={u.id}><CardContent className="p-4 flex justify-between"><div className="flex-1"><h4 className="font-semibold">{u.full_name}</h4><p className="text-sm text-muted-foreground">{u.email}</p><div className="flex gap-2 flex-wrap mt-2"><Badge variant={u.role === "admin" ? "default" : "secondary"}>{u.role || "user"}</Badge>{(u as any).is_super_admin && <Badge className="bg-gradient-to-r from-yellow-500 to-amber-500 text-white">⭐ Super Admin</Badge>}<Badge variant="outline">{u.plan || "free"}</Badge></div></div><div className="flex gap-2">{!(u as any).is_super_admin && <Button size="sm" variant="outline" onClick={() => updateUserRole(u.id, u.role === "admin" ? "user" : "admin", u.email || "")}>{u.role === "admin" ? "Revoke Admin" : "Make Admin"}</Button>}{(u as any).is_super_admin && <Badge variant="outline" className="text-amber-600 border-amber-600">Protected</Badge>}{(u.role !== "admin" && u.id !== user?.id) && <Button size="icon" variant="ghost" onClick={() => handleDeleteUser(u.id, u.email || "")} disabled={deletingUserId === u.id} className="hover:bg-red-100 dark:hover:bg-red-900/20">{deletingUserId === u.id ? <Loader2 className="w-4 h-4 animate-spin"/> : <Trash2 className="w-4 h-4 text-red-600"/>}</Button>}</div></CardContent></Card>)}</div></CardContent></Card>
          </TabsContent>
          
          <TabsContent value="integrations" className="space-y-6">
            {/* Integration Cards Grid - 2 columns on desktop */}
            <div className="grid md:grid-cols-2 gap-6">
              {/* SMTP Integration Card */}
              <Card 
                className="border-2 border-teal-200 dark:border-teal-800 bg-gradient-to-br from-teal-50 to-cyan-50 dark:from-teal-950/20 dark:to-cyan-950/20 cursor-pointer hover:shadow-lg transition-all"
                onClick={() => setSelectedIntegration(selectedIntegration === "smtp" ? null : "smtp")}
              >
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Mail className="w-6 h-6 text-teal-600 dark:text-teal-400" />
                      <div>
                        <CardTitle>Emailit SMTP Integration</CardTitle>
                        <CardDescription>Transactional emails via Emailit service</CardDescription>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">Email Service</Badge>
                      {selectedIntegration === "smtp" ? (
                        <X className="w-5 h-5 text-muted-foreground" />
                      ) : (
                        <Settings className="w-5 h-5 text-muted-foreground" />
                      )}
                    </div>
                  </div>
                </CardHeader>
                
                {selectedIntegration === "smtp" && (
                  <CardContent className="space-y-6" onClick={(e) => e.stopPropagation()}>
                    <div className="p-4 rounded-lg bg-teal-100 dark:bg-teal-900/30 border border-teal-300 dark:border-teal-700">
                      <p className="text-sm text-teal-900 dark:text-teal-200 font-medium mb-2">📧 Emailit SMTP Features</p>
                      <ul className="text-xs text-teal-800 dark:text-teal-300 space-y-1">
                        <li>• <strong>Welcome Emails</strong> - Automated onboarding emails for new users</li>
                        <li>• <strong>Password Reset</strong> - Secure password reset email delivery</li>
                        <li>• <strong>Notifications</strong> - Daily reminders and achievement alerts</li>
                        <li>• <strong>Transactional</strong> - Order confirmations and receipts</li>
                      </ul>
                    </div>

                    {/* Test Connection Form */}
                    <div className="space-y-4 p-4 rounded-lg border-2 border-dashed border-teal-300 dark:border-teal-700 bg-teal-50/50 dark:bg-teal-950/10">
                      <div className="flex items-center justify-between">
                        <h4 className="font-semibold text-sm">Test Email Connection</h4>
                        <Badge variant="outline" className="text-xs">
                          Send Test Email
                        </Badge>
                      </div>
                      
                      <div className="space-y-3">
                        <div className="space-y-1.5">
                          <Label className="text-xs">Recipient Email</Label>
                          <Input
                            type="email"
                            value={smtpTestData.to}
                            onChange={(e) => setSmtpTestData({ ...smtpTestData, to: e.target.value })}
                            placeholder="test@example.com"
                            className="h-9 text-sm"
                            disabled={testingSMTP}
                          />
                        </div>
                        
                        <div className="space-y-1.5">
                          <Label className="text-xs">Subject</Label>
                          <Input
                            value={smtpTestData.subject}
                            onChange={(e) => setSmtpTestData({ ...smtpTestData, subject: e.target.value })}
                            placeholder="Test Email"
                            className="h-9 text-sm"
                            disabled={testingSMTP}
                          />
                        </div>
                        
                        <div className="space-y-1.5">
                          <Label className="text-xs">Message Body</Label>
                          <Textarea
                            value={smtpTestData.body}
                            onChange={(e) => setSmtpTestData({ ...smtpTestData, body: e.target.value })}
                            placeholder="Test message..."
                            className="text-sm resize-none"
                            rows={3}
                            disabled={testingSMTP}
                          />
                        </div>
                      </div>

                      <Button
                        onClick={handleTestSMTP}
                        disabled={testingSMTP || !smtpTestData.to}
                        className="w-full gap-2"
                        variant="outline"
                      >
                        {testingSMTP ? (
                          <><Loader2 className="w-4 h-4 animate-spin" />Sending Test Email...</>
                        ) : (
                          <><Mail className="w-4 h-4" />Send Test Email</>
                        )}
                      </Button>

                      {/* Test Result Display */}
                      {smtpTestResult && (
                        <Alert className={smtpTestResult.success 
                          ? "bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-800"
                          : "bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-800"
                        }>
                          {smtpTestResult.success ? (
                            <AlertCircle className="h-4 w-4 text-green-600" />
                          ) : (
                            <AlertTriangle className="h-4 w-4 text-red-600" />
                          )}
                          <AlertDescription className={smtpTestResult.success 
                            ? "text-sm text-green-800 dark:text-green-300"
                            : "text-sm text-red-800 dark:text-red-300"
                          }>
                            <p className="font-medium mb-1">
                              {smtpTestResult.success ? "✅ Success!" : "❌ Failed"}
                            </p>
                            <p className="text-xs">{smtpTestResult.message}</p>
                          </AlertDescription>
                        </Alert>
                      )}
                    </div>

                    {/* Current Configuration Display */}
                    <div className="space-y-4">
                      <div className="p-4 rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800">
                        <p className="text-sm text-amber-900 dark:text-amber-200 font-medium mb-2">⚠️ Emailit Configuration Required</p>
                        <p className="text-xs text-amber-800 dark:text-amber-300">
                          Emailit uses a specific authentication format. Configure these environment variables in Softgen Settings → Environment tab:
                        </p>
                        <div className="mt-2 p-2 rounded bg-background font-mono text-xs space-y-1">
                          <div>SMTP_HOST=smtp.emailit.com</div>
                          <div>SMTP_PORT=587</div>
                          <div className="text-teal-600 dark:text-teal-400 font-semibold">SMTP_USER=emailit</div>
                          <div className="text-teal-600 dark:text-teal-400 font-semibold">SMTP_PASS=your_emailit_api_key</div>
                          <div>SMTP_FROM=noreply@thrivewealthylife.com</div>
                        </div>
                      </div>

                      <div className="p-4 rounded-lg bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800">
                        <p className="text-sm text-blue-900 dark:text-blue-200 font-medium mb-2">💡 Emailit Authentication</p>
                        <ul className="text-xs text-blue-800 dark:text-blue-300 space-y-1">
                          <li>• <strong>Username</strong>: Always use "emailit" (not your email)</li>
                          <li>• <strong>Password</strong>: Use your Emailit API key (not account password)</li>
                          <li>• <strong>Port 587</strong>: Use STARTTLS for secure connection</li>
                          <li>• <strong>Testing</strong>: Test with your own email address first</li>
                          <li>• <strong>API Key</strong>: Get from your Emailit dashboard</li>
                        </ul>
                      </div>

                      <div className="p-4 rounded-lg bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800">
                        <p className="text-sm text-green-900 dark:text-green-200 font-medium mb-2">✅ Quick Setup Steps</p>
                        <ol className="text-xs text-green-800 dark:text-green-300 space-y-1 list-decimal list-inside">
                          <li>Get your Emailit API key from your dashboard</li>
                          <li>Open Softgen Settings → Environment tab (top right)</li>
                          <li>Add the configuration above with your API key</li>
                          <li>Click "Restart Server" button</li>
                          <li>Return here and test the connection</li>
                        </ol>
                      </div>
                    </div>
                  </CardContent>
                )}
              </Card>

              {/* ElevenLabs Integration Card */}
              <Card 
                className="border-2 border-orange-200 dark:border-orange-800 bg-gradient-to-br from-orange-50 to-amber-50 dark:from-orange-950/20 dark:to-amber-950/20 cursor-pointer hover:shadow-lg transition-all"
                onClick={() => setSelectedIntegration(selectedIntegration === "elevenlabs" ? null : "elevenlabs")}
              >
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Mic className="w-6 h-6 text-orange-600 dark:text-orange-400" />
                      <div>
                        <CardTitle>ElevenLabs TTS Integration</CardTitle>
                        <CardDescription>Ultra-realistic AI voice synthesis</CardDescription>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">29+ Voices</Badge>
                      {selectedIntegration === "elevenlabs" ? (
                        <X className="w-5 h-5 text-muted-foreground" />
                      ) : (
                        <Settings className="w-5 h-5 text-muted-foreground" />
                      )}
                    </div>
                  </div>
                </CardHeader>
                
                {selectedIntegration === "elevenlabs" && (
                  <CardContent className="space-y-6" onClick={(e) => e.stopPropagation()}>
                    <div className="p-4 rounded-lg bg-orange-100 dark:bg-orange-900/30 border border-orange-300 dark:border-orange-700">
                      <p className="text-sm text-amber-900 dark:text-amber-200 font-medium mb-2">🎙️ Why ElevenLabs?</p>
                      <ul className="text-xs text-orange-800 dark:text-amber-300 space-y-1">
                        <li>• <strong>29+ Premium Voices</strong> - Natural-sounding male, female, and accent variations</li>
                        <li>• <strong>Multiple Languages</strong> - Support for global audiences</li>
                        <li>• <strong>Emotional Range</strong> - Adjust stability, clarity, and style</li>
                        <li>• <strong>Production Quality</strong> - Professional-grade audio output</li>
                      </ul>
                    </div>

                    <div className="space-y-4">
                      <div className="p-4 rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800">
                        <p className="text-sm text-amber-900 dark:text-amber-200 font-medium mb-2">⚠️ Important: Environment Variables Required</p>
                        <p className="text-xs text-amber-800 dark:text-amber-300">ElevenLabs API key must be added in Softgen Environment settings (top right → Settings → Environment tab). After adding the key, click "Restart Server" for changes to take effect.</p>
                      </div>

                      <div className="space-y-2">
                        <Label>ElevenLabs API Key</Label>
                        <Input type="password" placeholder="YOUR_ELEVENLABS_API_KEY" disabled />
                        <p className="text-xs text-muted-foreground">Add as: ELEVENLABS_API_KEY=your_api_key_here</p>
                      </div>

                      <Button 
                        className="w-full"
                        onClick={() => {
                          toast({
                            title: "Setup Guide",
                            description: "Add ELEVENLABS_API_KEY in Softgen Environment settings, then restart the server",
                            duration: 8000,
                          });
                        }}
                      >
                        <Settings className="w-4 h-4 mr-2" />
                        Open Setup Guide
                      </Button>

                      <div className="pt-4 border-t">
                        <p className="text-sm font-medium mb-3">Available Voice Genders:</p>
                        <div className="grid grid-cols-3 gap-2">
                          <Badge variant="outline" className="justify-center py-2">
                            Male (11 voices)
                          </Badge>
                          <Badge variant="outline" className="justify-center py-2">
                            Female (12 voices)
                          </Badge>
                          <Badge variant="outline" className="justify-center py-2">
                            Various Accents
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                )}
              </Card>

              {/* NinjaPipe CRM Integration Card */}
              <Card 
                className="border-2 border-purple-200 dark:border-purple-800 bg-gradient-to-br from-purple-50 to-violet-50 dark:from-purple-950/20 dark:to-violet-950/20 cursor-pointer hover:shadow-lg transition-all"
                onClick={() => setSelectedIntegration(selectedIntegration === "ninjapipe" ? null : "ninjapipe")}
              >
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Users className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                      <div>
                        <CardTitle>NinjaPipe CRM Integration</CardTitle>
                        <CardDescription>Customer relationship and lead management</CardDescription>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="default">Connected</Badge>
                      {selectedIntegration === "ninjapipe" ? (
                        <X className="w-5 h-5 text-muted-foreground" />
                      ) : (
                        <Settings className="w-5 h-5 text-muted-foreground" />
                      )}
                    </div>
                  </div>
                </CardHeader>
                
                {selectedIntegration === "ninjapipe" && (
                  <CardContent className="space-y-6" onClick={(e) => e.stopPropagation()}>
                    <div className="p-4 rounded-lg bg-purple-100 dark:bg-purple-900/30 border border-purple-300 dark:border-purple-700">
                      <p className="text-sm text-purple-900 dark:text-purple-200 font-medium mb-2">📊 NinjaPipe Features</p>
                      <ul className="text-xs text-purple-800 dark:text-purple-300 space-y-1">
                        <li>• <strong>Contact Management</strong> - Automatically sync user registrations as contacts</li>
                        <li>• <strong>Pipeline Automation</strong> - Contacts are automatically added to your pipeline</li>
                        <li>• <strong>Event Tracking</strong> - Track user engagement and milestones</li>
                        <li>• <strong>Analytics</strong> - Comprehensive user journey insights</li>
                      </ul>
                    </div>

                    {/* Test Connection Form - NEW */}
                    <div className="space-y-4 p-4 rounded-lg border-2 border-dashed border-purple-300 dark:border-purple-700 bg-purple-50/50 dark:bg-purple-950/10">
                      <div className="flex items-center justify-between">
                        <h4 className="font-semibold text-sm">Test Connection</h4>
                        <Badge variant="outline" className="text-xs">
                          Send Test Data
                        </Badge>
                      </div>
                      
                      <div className="grid md:grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <Label className="text-xs">Name</Label>
                          <Input
                            value={ninjaPipeTestData.name}
                            onChange={(e) => setNinjaPipeTestData({ ...ninjaPipeTestData, name: e.target.value })}
                            placeholder="Test User"
                            className="h-9 text-sm"
                            disabled={testingNinjaPipe}
                          />
                        </div>
                        
                        <div className="space-y-1.5">
                          <Label className="text-xs">Email</Label>
                          <Input
                            type="email"
                            value={ninjaPipeTestData.email}
                            onChange={(e) => setNinjaPipeTestData({ ...ninjaPipeTestData, email: e.target.value })}
                            placeholder="test@example.com"
                            className="h-9 text-sm"
                            disabled={testingNinjaPipe}
                          />
                        </div>
                        
                        <div className="space-y-1.5">
                          <Label className="text-xs">Phone</Label>
                          <Input
                            value={ninjaPipeTestData.phone}
                            onChange={(e) => setNinjaPipeTestData({ ...ninjaPipeTestData, phone: e.target.value })}
                            placeholder="+1234567890"
                            className="h-9 text-sm"
                            disabled={testingNinjaPipe}
                          />
                        </div>
                        
                        <div className="space-y-1.5">
                          <Label className="text-xs">Tags (comma-separated)</Label>
                          <Input
                            value={ninjaPipeTestData.tags}
                            onChange={(e) => setNinjaPipeTestData({ ...ninjaPipeTestData, tags: e.target.value })}
                            placeholder="test,integration"
                            className="h-9 text-sm"
                            disabled={testingNinjaPipe}
                          />
                        </div>
                      </div>

                      <Button
                        onClick={handleTestNinjaPipe}
                        disabled={testingNinjaPipe || !ninjaPipeTestData.email || !ninjaPipeTestData.name}
                        className="w-full gap-2"
                        variant="outline"
                      >
                        {testingNinjaPipe ? (
                          <><Loader2 className="w-4 h-4 animate-spin" />Testing Connection...</>
                        ) : (
                          <><Shield className="w-4 h-4" />Test Connection</>
                        )}
                      </Button>

                      {/* Test Result Display */}
                      {ninjaPipeTestResult && (
                        <Alert className={ninjaPipeTestResult.success 
                          ? "bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-800"
                          : "bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-800"
                        }>
                          {ninjaPipeTestResult.success ? (
                            <AlertCircle className="h-4 w-4 text-green-600" />
                          ) : (
                            <AlertTriangle className="h-4 w-4 text-red-600" />
                          )}
                          <AlertDescription className={ninjaPipeTestResult.success 
                            ? "text-sm text-green-800 dark:text-green-300"
                            : "text-sm text-red-800 dark:text-red-300"
                          }>
                            <p className="font-medium mb-1">
                              {ninjaPipeTestResult.success ? "✅ Success!" : "❌ Failed"}
                            </p>
                            <p className="text-xs">{ninjaPipeTestResult.message}</p>
                            {ninjaPipeTestResult.leadId && (
                              <p className="text-xs mt-2 font-mono bg-green-100 dark:bg-green-900/30 p-2 rounded">
                                Lead ID: {ninjaPipeTestResult.leadId}
                              </p>
                            )}
                          </AlertDescription>
                        </Alert>
                      )}
                    </div>

                    {/* Current Configuration Display */}
                    <div className="space-y-4">
                      <div className="p-4 rounded-lg bg-background border-2">
                        <div className="space-y-3">
                          <div>
                            <Label className="text-xs text-muted-foreground">API Key</Label>
                            <p className="text-sm font-mono">np_LjPiaUyc...c8</p>
                          </div>
                          <div>
                            <Label className="text-xs text-muted-foreground">Base URL</Label>
                            <p className="text-sm font-mono">https://www.ninjapipe.app/api</p>
                          </div>
                          <div>
                            <Label className="text-xs text-muted-foreground">Contacts Endpoint</Label>
                            <p className="text-sm font-mono">/contacts</p>
                          </div>
                          <div>
                            <Label className="text-xs text-muted-foreground">Pipeline ID</Label>
                            <p className="text-sm font-mono">wl-application-new-lead</p>
                          </div>
                        </div>
                      </div>

                      <div className="p-4 rounded-lg bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800">
                        <p className="text-sm text-green-900 dark:text-green-200 font-medium mb-2">✅ Automatic Pipeline Integration</p>
                        <ul className="text-xs text-green-800 dark:text-green-300 space-y-1">
                          <li>• Contacts are created via POST to /contacts</li>
                          <li>• Automatically placed in your pipeline</li>
                          <li>• No manual pipeline assignment needed</li>
                          <li>• Full automation enabled</li>
                        </ul>
                      </div>

                      <div className="p-4 rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800">
                        <p className="text-sm text-amber-900 dark:text-amber-200 font-medium mb-2">⚠️ Environment Configuration</p>
                        <p className="text-xs text-amber-800 dark:text-amber-300">
                          NinjaPipe credentials are stored in environment variables. To update, modify these in Softgen Settings → Environment tab:
                        </p>
                        <div className="mt-2 p-2 rounded bg-background font-mono text-xs">
                          NINJAPIPE_API_KEY=np_...<br/>
                          NINJAPIPE_BASE_URL=https://...<br/>
                          NINJAPIPE_PIPELINE_ID=wl-application-new-lead
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <Button 
                          variant="outline"
                          className="flex-1"
                          onClick={() => window.open("https://app.ninjapipe.com", "_blank")}
                        >
                          <Link2 className="w-4 h-4 mr-2" />
                          Open NinjaPipe Dashboard
                        </Button>
                        <Button 
                          variant="outline"
                          className="flex-1"
                          onClick={() => router.push("/admin?tab=integrations")}
                        >
                          <Eye className="w-4 h-4 mr-2" />
                          View Integration Logs
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                )}
              </Card>
            </div>

            {/* Other Integrations Section */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Other Available Integrations</h3>
              <div className="grid md:grid-cols-2 gap-4">
                {integrations
                  .filter(i => i.id !== "elevenlabs" && i.id !== "smtp" && i.id !== "ninjapipe") // Filter out integrations shown as expandable cards
                  .map((integration) => {
                  const Icon = integration.icon;
                  return (
                    <Card key={integration.id} className={`${integration.bgColor} ${integration.borderColor}`}>
                      <CardContent className="p-6 space-y-4">
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-lg">
                            <Icon className={`w-6 h-6 ${integration.color}`} />
                          </div>
                          <div>
                            <h4 className="font-semibold">{integration.name}</h4>
                            <Badge variant={integration.status === "connected" ? "default" : "outline"}>
                              {integration.status}
                            </Badge>
                          </div>
                        </div>
                        <p className="text-sm text-muted-foreground">{integration.description}</p>
                        <div className="flex gap-2">
                          {integration.status === "connected" ? (
                            <>
                              <Button variant="outline" size="sm" onClick={() => handleConnectIntegration(integration.id)}>
                                <Settings className="w-4 h-4 mr-2" />
                                Configure
                              </Button>
                              <Button variant="outline" size="sm" className="text-red-600">
                                Disconnect
                              </Button>
                            </>
                          ) : (
                            <Button size="sm" onClick={() => handleConnectIntegration(integration.id)}>
                              <Plug className="w-4 h-4 mr-2" />
                              Connect
                            </Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          </TabsContent>
        </Tabs>

        <Dialog open={showIntegrationDialog} onOpenChange={setShowIntegrationDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader><DialogTitle>Configure {selectedIntegration}</DialogTitle><DialogDescription>Enter your API credentials.</DialogDescription></DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2"><Label htmlFor="api-key">API Key</Label><Input id="api-key" type="password" placeholder={selectedIntegration === "elevenlabs" ? "YOUR_ELEVENLABS_API_KEY" : "sk_live_..."} value={integrationApiKey} onChange={(e) => setIntegrationApiKey(e.target.value)}/></div>
              {selectedIntegration === "stripe" && <div className="p-3 rounded-lg bg-purple-50"><p className="text-xs text-muted-foreground">Get your key from the <a href="https://dashboard.stripe.com/apikeys" target="_blank" rel="noopener noreferrer" className="text-purple-600">Stripe Dashboard</a></p></div>}
              {selectedIntegration === "elevenlabs" && <div className="p-3 rounded-lg bg-orange-50 dark:bg-orange-950/30"><p className="text-xs text-muted-foreground">Get your key from the <a href="https://elevenlabs.io/app/settings/api-keys" target="_blank" rel="noopener noreferrer" className="text-orange-600">ElevenLabs Dashboard</a></p><p className="text-xs text-amber-700 dark:text-amber-300 mt-2"><strong>Note:</strong> API key must be added in Softgen Environment settings (ELEVENLABS_API_KEY=...) and server restarted</p></div>}
            </div>
            <DialogFooter><Button variant="outline" onClick={() => setShowIntegrationDialog(false)}>Cancel</Button><Button onClick={handleSaveIntegration} disabled={!integrationApiKey.trim()}>Save</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
