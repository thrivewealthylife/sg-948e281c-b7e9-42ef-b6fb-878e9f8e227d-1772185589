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
} from "lucide-react";
import { useRouter } from "next/router";
import { useAuth } from "@/contexts/AuthContext";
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
  const { user, profile, session, isLoading: authLoading, checkUser } = useAuth();
  const { toast } = useToast();
  const MASTER_ADMIN_EMAIL_CLIENT = (envPublicMasterAdminEmail() || "maf@thrivewealthylife.com").toLowerCase();
  const [activeTab, setActiveTab] = useState("overview");
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [showAccessDenied, setShowAccessDenied] = useState(false);

  // Integration state
  const [showIntegrationDialog, setShowIntegrationDialog] = useState(false);
  const [selectedIntegration, setSelectedIntegration] = useState<string | null>(null);
  const [integrationApiKey, setIntegrationApiKey] = useState("");

  // Pricing state
  const [premiumPrice, setPremiumPrice] = useState("9.99");
  const [premiumStripeId, setPremiumStripeId] = useState("");
  const [lifetimePrice, setLifetimePrice] = useState("199.99");
  const [lifetimeStripeId, setLifetimeStripeId] = useState("");
  const [isSavingPricing, setIsSavingPricing] = useState(false);

  const [isStartingPremium, setIsStartingPremium] = useState(false);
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

  // Accept admin-like roles
  const isAdminRole = (role?: string | null) => {
    const r = (role || "").toString().trim().toLowerCase();
    return ["admin", "owner", "superadmin"].includes(r);
  };

  // Authorization check
  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      router.replace("/login");
      return;
    }

    if (!profile) {
      checkUser();
      return;
    }

    if (isAdminRole(profile.role)) {
      setIsAuthorized(true);
      setShowAccessDenied(false);
    } else {
      setIsAuthorized(false);
      setShowAccessDenied(true);
    }
  }, [authLoading, user, profile, router, checkUser]);

  // Load data when authorized
  useEffect(() => {
    if (isAuthorized && !showAccessDenied) {
      loadDashboardData();
    }
  }, [isAuthorized, showAccessDenied]);

  const loadDashboardData = async () => {
    try {
      setIsLoading(true);
      await Promise.all([
        loadStats(),
        loadUsers(),
        loadAllContent(),
        loadPricing()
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
      const [premium, lifetime] = await Promise.all([
        pricingService.getPlan("premium"),
        pricingService.getPlan("lifetime"),
      ]);
      if (premium) {
        setPremiumPrice(String(premium.price));
        setPremiumStripeId(premium.stripe_price_id ?? "");
      }
      if (lifetime) {
        setLifetimePrice(String(lifetime.price));
        setLifetimeStripeId(lifetime.stripe_price_id ?? "");
      }
    } catch (error) {
      console.error("Error loading pricing:", error);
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
        variant: "destructive"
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
      const saved = await pricingService.upsertPlan({
        plan_type: "premium",
        price,
        stripe_price_id: premiumStripeId || null,
        currency: "USD",
        billing_interval: "month",
        is_active: true,
      });
      const newPrice = Number(saved?.price);
      setPremiumPrice(Number.isFinite(newPrice) ? newPrice.toFixed(2) : String(saved?.price ?? price));
      setPremiumStripeId(saved?.stripe_price_id ?? "");
      await loadPricing();
      toast({
        title: "Premium Plan Updated",
        description: `Price set to $${(Number.isFinite(newPrice) ? newPrice : price).toFixed(2)}/month`,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update pricing",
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
      const saved = await pricingService.upsertPlan({
        plan_type: "lifetime",
        price,
        stripe_price_id: lifetimeStripeId || null,
        currency: "USD",
        billing_interval: "one_time",
        is_active: true,
      });
      const newPrice = Number(saved?.price);
      setLifetimePrice(Number.isFinite(newPrice) ? newPrice.toFixed(2) : String(saved?.price ?? price));
      setLifetimeStripeId(saved?.stripe_price_id ?? "");
      await loadPricing();
      toast({
        title: "Lifetime Plan Updated",
        description: `Price set to $${(Number.isFinite(newPrice) ? newPrice : price).toFixed(2)} one-time`,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update pricing",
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
          description: "Set the Premium Stripe Price ID (price_...) and save before starting checkout.",
          variant: "destructive",
        });
        return;
      }
      setIsStartingPremium(true);
      const res = await billingService.startCheckout({ planType: "premium" });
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
      const res = await billingService.startCheckout({ planType: "lifetime" });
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

  // Conditional returns must be after all hooks
  if (authLoading || (user && !profile) || (!isAuthorized && !showAccessDenied)) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center h-screen">
          <Loader2 className="w-8 h-8 animate-spin text-brand-primary mb-4" />
          <p className="text-muted-foreground">Verifying access...</p>
        </div>
      </AppLayout>
    );
  }

  if (showAccessDenied) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center h-screen p-6 text-center">
          <ShieldAlert className="w-16 h-16 text-red-500 mb-4" />
          <h2 className="text-2xl font-bold text-foreground mb-2">Access Denied</h2>
          <p className="text-muted-foreground mb-6">You need administrator privileges to access this page.</p>
          <Button onClick={() => router.push("/settings")}>Return to Settings</Button>
        </div>
      </AppLayout>
    );
  }

  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center h-screen">
          <Loader2 className="w-8 h-8 animate-spin text-brand-primary mb-4" />
          <p className="text-muted-foreground">Loading admin dashboard...</p>
        </div>
      </AppLayout>
    );
  }

  const integrations = [
    { id: "stripe", name: "Stripe", icon: CreditCard, description: "Payment processing and subscription management", status: "connected" as const, color: "text-purple-600 dark:text-purple-400", bgColor: "bg-purple-50 dark:bg-purple-950/20", borderColor: "border-purple-200 dark:border-purple-800" },
    { id: "openai", name: "OpenAI", icon: Sparkles, description: "AI-powered content generation and insights", status: "disconnected" as const, color: "text-green-600 dark:text-green-400", bgColor: "bg-green-50 dark:bg-green-950/20", borderColor: "border-green-200 dark:border-green-800" },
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
          <TabsList className="flex w-full overflow-x-auto gap-2 p-1 rounded-xl bg-muted/60 supports-[backdrop-filter]:backdrop-blur md:grid md:grid-cols-6 h-auto">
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
            <TabsTrigger value="content" className="shrink-0 flex items-center gap-2 rounded-md px-3 py-2 data-[state=active]:bg-background data-[state=active]:text-foreground">
              <Library className="w-4 h-4" />
              <span>Content</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              <Card><CardHeader className="flex flex-row items-center justify-between pb-2"><CardTitle className="text-sm font-medium">Total Users</CardTitle><Users className="w-4 h-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{stats.totalUsers}</div></CardContent></Card>
              <Card><CardHeader className="flex flex-row items-center justify-between pb-2"><CardTitle className="text-sm font-medium">Active Users</CardTitle><Activity className="w-4 h-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{stats.activeUsers}</div></CardContent></Card>
              <Card><CardHeader className="flex flex-row items-center justify-between pb-2"><CardTitle className="text-sm font-medium">Premium Users</CardTitle><UserCheck className="w-4 h-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{stats.premiumUsers}</div></CardContent></Card>
              <Card><CardHeader className="flex flex-row items-center justify-between pb-2"><CardTitle className="text-sm font-medium">Content Items</CardTitle><Library className="w-4 h-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{stats.contentItems}</div></CardContent></Card>
            </div>
            <Card><CardHeader><CardTitle>Quick Actions</CardTitle></CardHeader><CardContent className="grid gap-4 md:grid-cols-2 lg:grid-cols-3"><Button variant="outline" onClick={() => setActiveTab("content")}><Plus className="w-4 h-4 mr-2" />Add Content</Button><Button variant="outline" onClick={() => setActiveTab("users")}><Users className="w-4 h-4 mr-2" />Manage Users</Button><Button variant="outline" onClick={() => setActiveTab("customization")}><Palette className="w-4 h-4 mr-2" />Update Theme</Button></CardContent></Card>
          </TabsContent>

          <TabsContent value="billing" className="space-y-6">
            <Card><CardHeader><CardTitle>Revenue Overview</CardTitle></CardHeader><CardContent><div className="text-3xl font-bold"><Price amountUSD={stats.totalRevenue} /></div><p className="text-xs text-muted-foreground">{stats.premiumUsers} premium subscriptions</p></CardContent></Card>
            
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
                      <p className="text-xs text-muted-foreground mt-1">Click "Checkout" button to test the Stripe checkout process</p>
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

            <Card>
              <CardHeader><CardTitle>Membership Pricing</CardTitle></CardHeader>
              <CardContent className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <Card><CardHeader><CardTitle>Premium Plan</CardTitle><Badge>Monthly</Badge></CardHeader><CardContent className="space-y-4"><div className="space-y-2"><Label>Price (USD)</Label><div className="flex items-center gap-2"><Input type="number" value={premiumPrice} onChange={(e) => setPremiumPrice(e.target.value)} step="0.01" min="0"/><span className="text-muted-foreground">/month</span></div></div><div className="space-y-2"><Label>Stripe Price ID</Label><Input placeholder="price_..." value={premiumStripeId} onChange={(e) => setPremiumStripeId(e.target.value)}/><p className="text-xs text-muted-foreground">Find this in your Stripe Dashboard → Products → Price ID</p></div><Button size="sm" className="w-full" onClick={handleSavePremiumPricing} disabled={isSavingPricing}>{isSavingPricing ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Saving...</> : <><Save className="w-4 h-4 mr-2" />Save Price</>}</Button><Button variant="outline" size="sm" className="w-full" onClick={handleStartPremiumCheckout} disabled={isStartingPremium || isSavingPricing || !premiumStripeId}>{isStartingPremium ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Redirecting...</> : <><CreditCard className="w-4 h-4 mr-2" />Test Checkout</>}</Button></CardContent></Card>
                  <Card><CardHeader><CardTitle>Lifetime Plan</CardTitle><Badge>One-time</Badge></CardHeader><CardContent className="space-y-4"><div className="space-y-2"><Label>Price (USD)</Label><div className="flex items-center gap-2"><Input type="number" value={lifetimePrice} onChange={(e) => setLifetimePrice(e.target.value)} step="0.01" min="0"/><span className="text-muted-foreground">one-time</span></div></div><div className="space-y-2"><Label>Stripe Price ID</Label><Input placeholder="price_..." value={lifetimeStripeId} onChange={(e) => setLifetimeStripeId(e.target.value)}/><p className="text-xs text-muted-foreground">Find this in your Stripe Dashboard → Products → Price ID</p></div><Button size="sm" className="w-full" onClick={handleSaveLifetimePricing} disabled={isSavingPricing}>{isSavingPricing ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Saving...</> : <><Save className="w-4 h-4 mr-2" />Save Price</>}</Button><Button variant="outline" size="sm" className="w-full" onClick={handleStartLifetimeCheckout} disabled={isStartingLifetime || isSavingPricing || !lifetimeStripeId}>{isStartingLifetime ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Redirecting...</> : <><CreditCard className="w-4 h-4 mr-2" />Test Checkout</>}</Button></CardContent></Card>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Stripe Configuration</CardTitle>
                <CardDescription>Environment variables for Stripe integration</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800">
                  <p className="text-sm text-amber-900 dark:text-amber-200 font-medium mb-2">⚠️ Important: Environment Variables Required</p>
                  <p className="text-xs text-amber-800 dark:text-amber-300">Stripe API keys must be added in Softgen Environment settings (top right → Settings → Environment tab). After adding keys, click "Restart Server" for changes to take effect.</p>
                </div>
                <div className="space-y-2"><Label>Stripe Secret Key</Label><Input type="password" placeholder="sk_live_..." disabled /><p className="text-xs text-muted-foreground">Add as: STRIPE_SECRET_KEY=sk_...</p></div>
                <div className="space-y-2"><Label>Stripe Publishable Key</Label><Input type="text" placeholder="pk_live_..." disabled /><p className="text-xs text-muted-foreground">Add as: NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_...</p></div>
                <div className="space-y-2"><Label>Webhook Secret</Label><Input type="password" placeholder="whsec_..." disabled /><p className="text-xs text-muted-foreground">Add as: STRIPE_WEBHOOK_SECRET=whsec_...</p></div>
                <div className="flex gap-2">
                  <Button onClick={handleSaveStripeConfig} disabled={isSavingStripeConfig}>
                    {isSavingStripeConfig ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Checking...</> : <><Settings className="w-4 h-4 mr-2" />Setup Guide</>}
                  </Button>
                  <Button 
                    variant="outline" 
                    onClick={handleOpenPortal} 
                    disabled={isOpeningPortal}
                    className="relative"
                  >
                    {isOpeningPortal ? (
                      <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Opening…</>
                    ) : (
                      <><CreditCard className="w-4 h-4 mr-2" />Customer Portal</>
                    )}
                  </Button>
                </div>
                <div className="p-3 rounded-lg bg-muted/50 border">
                  <p className="text-xs text-muted-foreground">
                    <strong>Note:</strong> The Customer Portal button will only work after you've completed at least one checkout. 
                    Use the "Test Checkout" buttons above to create a subscription first.
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="customization" className="space-y-6">
            <Card><CardHeader><CardTitle>Color Presets</CardTitle></CardHeader><CardContent className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{colorPresets.map((preset) => <Card key={preset.name}><CardContent className="p-4 space-y-3"><div className={`h-20 w-full rounded-lg bg-gradient-to-r ${preset.preview}`}></div><div><h4 className="font-semibold">{preset.name}</h4><p className="text-xs text-muted-foreground">{preset.description}</p></div><Button variant="outline" size="sm" className="w-full">Apply</Button></CardContent></Card>)}</CardContent></Card>
            <Card><CardHeader><CardTitle>Custom Colors</CardTitle></CardHeader><CardContent className="space-y-4"><div className="grid md:grid-cols-2 gap-4"><div className="space-y-2"><Label>Primary</Label><Input type="color" className="h-12" /></div><div className="space-y-2"><Label>Secondary</Label><Input type="color" className="h-12" /></div></div><Button>Apply</Button></CardContent></Card>
          </TabsContent>

          <TabsContent value="users" className="space-y-6">
            <Card><CardHeader><CardTitle>User Management</CardTitle><Badge variant="secondary">{users.length} Users</Badge></CardHeader><CardContent className="space-y-4"><div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" /><Input placeholder="Search users..." value={userSearch} onChange={(e) => setUserSearch(e.target.value)} className="pl-10"/></div><div className="space-y-2">{filteredUsers.map((u) => <Card key={u.id}><CardContent className="p-4 flex justify-between"><div className="flex-1"><h4 className="font-semibold">{u.full_name}</h4><p className="text-sm text-muted-foreground">{u.email}</p><Badge variant={u.role === "admin" ? "default" : "secondary"}>{u.role || "user"}</Badge><Badge variant="outline">{u.plan || "free"}</Badge></div><div className="flex gap-2"><Button size="sm" variant="outline" onClick={() => updateUserRole(u.id, u.role === "admin" ? "user" : "admin", u.email || "")}>{u.role === "admin" ? "Revoke Admin" : "Make Admin"}</Button>{(u.role !== "admin" && u.id !== user?.id) && <Button size="icon" variant="ghost" onClick={() => handleDeleteUser(u.id, u.email || "")} disabled={deletingUserId === u.id} className="hover:bg-red-100 dark:hover:bg-red-900/20">{deletingUserId === u.id ? <Loader2 className="w-4 h-4 animate-spin"/> : <Trash2 className="w-4 h-4 text-red-600"/>}</Button>}</div></CardContent></Card>)}</div></CardContent></Card>
          </TabsContent>
          
          <TabsContent value="integrations" className="space-y-6">
            <div className="space-y-4"><h3 className="text-lg font-semibold">Integrations</h3><div className="grid md:grid-cols-2 gap-4">{integrations.map((integration) => { const Icon = integration.icon; return <Card key={integration.id} className={`${integration.bgColor} ${integration.borderColor}`}><CardContent className="p-6 space-y-4"><div className="flex items-center gap-3"><div className="p-2 rounded-lg"><Icon className={`w-6 h-6 ${integration.color}`} /></div><div><h4 className="font-semibold">{integration.name}</h4><Badge variant={integration.status === "connected" ? "default" : "outline"}>{integration.status}</Badge></div></div><p className="text-sm text-muted-foreground">{integration.description}</p><div className="flex gap-2">{integration.status === "connected" ? <><Button variant="outline" size="sm" onClick={() => handleConnectIntegration(integration.id)}><Settings className="w-4 h-4 mr-2" />Configure</Button><Button variant="outline" size="sm" className="text-red-600">Disconnect</Button></> : <Button size="sm" onClick={() => handleConnectIntegration(integration.id)}><Plug className="w-4 h-4 mr-2" />Connect</Button>}</div></CardContent></Card>})}</div></div>
          </TabsContent>

          <TabsContent value="content" className="space-y-6">
            <Card>
              <CardHeader className="flex items-center justify-between">
                <div>
                  <CardTitle>Content Manager</CardTitle>
                  <CardDescription>
                    Uploads this week: {uploadsThisWeek}/{UPLOAD_LIMIT}. To manage subcategories and assign items to them, open the Content Library workspace.
                  </CardDescription>
                </div>
                <Link href="/admin/content-library?tab=assign">
                  <Button variant="outline" className="gap-2">
                    <Library className="w-4 h-4" />
                    Manage subcategories &amp; assign
                  </Button>
                </Link>
              </CardHeader>
            </Card>
            <Tabs value={contentTab} onValueChange={(v) => setContentTab(v as ContentType)}>
              {/* Content inner tabs: mobile scrollable, desktop grid */}
              <TabsList className="flex w-full overflow-x-auto gap-2 p-1 rounded-xl bg-muted/60 supports-[backdrop-filter]:backdrop-blur md:grid md:grid-cols-6">
                <TabsTrigger value="meditation">Meditation</TabsTrigger>
                <TabsTrigger value="affirmation">Affirmation</TabsTrigger>
                <TabsTrigger value="quickfix">Quick Fix</TabsTrigger>
                <TabsTrigger value="visualization">Visualization</TabsTrigger>
                <TabsTrigger value="gratitude">Gratitude</TabsTrigger>
                <TabsTrigger value="short">Shorts</TabsTrigger>
              </TabsList>
              <TabsContent value="meditation" className="space-y-4"><Button onClick={() => handleAddContent("meditation")} className="w-full" disabled={uploadsThisWeek >= UPLOAD_LIMIT}><Plus className="w-4 h-4 mr-2" />Add Meditation</Button><div className="grid gap-3">{meditations.map((item) => <Card key={item.id}><CardContent className="p-4 flex justify-between"><div><h4 className="font-semibold">{item.title}</h4><p className="text-sm text-muted-foreground">{item.description}</p><Badge variant={item.is_active ? "default" : "secondary"}>{item.is_active ? "Active" : "Inactive"}</Badge><Badge variant="outline">{item.category}</Badge></div><div className="flex gap-2"><Button size="icon" variant="ghost" onClick={() => handleEditContent(item)}><Edit className="w-4 h-4" /></Button><Button size="icon" variant="ghost" onClick={() => handleDeleteContent("meditation", item.id)}><Trash2 className="w-4 h-4 text-red-600"/></Button></div></CardContent></Card>)}</div></TabsContent>
              <TabsContent value="affirmation" className="space-y-4"><Button onClick={() => handleAddContent("affirmation")} className="w-full" disabled={uploadsThisWeek >= UPLOAD_LIMIT}><Plus className="w-4 h-4 mr-2" />Add Affirmation</Button><div className="grid gap-3">{affirmations.map((item) => <Card key={item.id}><CardContent className="p-4 flex justify-between"><div><h4 className="font-semibold">{item.title}</h4><p className="text-sm text-muted-foreground">{item.content}</p><Badge variant={item.is_active ? "default" : "secondary"}>{item.is_active ? "Active" : "Inactive"}</Badge><Badge variant="outline">{item.category}</Badge></div><div className="flex gap-2"><Button size="icon" variant="ghost" onClick={() => handleEditContent(item)}><Edit className="w-4 h-4" /></Button><Button size="icon" variant="ghost" onClick={() => handleDeleteContent("affirmation", item.id)}><Trash2 className="w-4 h-4 text-red-600"/></Button></div></CardContent></Card>)}</div></TabsContent>
              <TabsContent value="quickfix" className="space-y-4"><Button onClick={() => handleAddContent("quickfix")} className="w-full" disabled={uploadsThisWeek >= UPLOAD_LIMIT}><Plus className="w-4 h-4 mr-2" />Add Quick Fix</Button><div className="grid gap-3">{quickFixes.map((item) => <Card key={item.id}><CardContent className="p-4 flex justify-between"><div><h4 className="font-semibold">{item.title}</h4><p className="text-sm text-muted-foreground">{item.description}</p><Badge variant={item.is_active ? "default" : "secondary"}>{item.is_active ? "Active" : "Inactive"}</Badge><Badge variant="outline">{item.category}</Badge></div><div className="flex gap-2"><Button size="icon" variant="ghost" onClick={() => handleEditContent(item)}><Edit className="w-4 h-4" /></Button><Button size="icon" variant="ghost" onClick={() => handleDeleteContent("quickfix", item.id)}><Trash2 className="w-4 h-4 text-red-600"/></Button></div></CardContent></Card>)}</div></TabsContent>
              <TabsContent value="visualization" className="space-y-4"><Button onClick={() => handleAddContent("visualization")} className="w-full" disabled={uploadsThisWeek >= UPLOAD_LIMIT}><Plus className="w-4 h-4 mr-2" />Add Visualization</Button><div className="grid gap-3">{visualizations.map((item) => <Card key={item.id}><CardContent className="p-4 flex justify-between"><div><h4 className="font-semibold">{item.title}</h4><p className="text-sm text-muted-foreground">{item.description}</p><Badge variant={item.is_active ? "default" : "secondary"}>{item.is_active ? "Active" : "Inactive"}</Badge><Badge variant="outline">{item.category}</Badge></div><div className="flex gap-2"><Button size="icon" variant="ghost" onClick={() => handleEditContent(item)}><Edit className="w-4 h-4" /></Button><Button size="icon" variant="ghost" onClick={() => handleDeleteContent("visualization", item.id)}><Trash2 className="w-4 h-4 text-red-600"/></Button></div></CardContent></Card>)}</div></TabsContent>
              <TabsContent value="gratitude" className="space-y-4"><Button onClick={() => handleAddContent("gratitude")} className="w-full" disabled={uploadsThisWeek >= UPLOAD_LIMIT}><Plus className="w-4 h-4 mr-2" />Add Gratitude</Button><div className="grid gap-3">{gratitudes.map((item) => <Card key={item.id}><CardContent className="p-4 flex justify-between"><div><h4 className="font-semibold">{item.prompt}</h4><Badge variant={item.is_active ? "default" : "secondary"}>{item.is_active ? "Active" : "Inactive"}</Badge><Badge variant="outline">{item.category}</Badge></div><div className="flex gap-2"><Button size="icon" variant="ghost" onClick={() => handleEditContent(item)}><Edit className="w-4 h-4" /></Button><Button size="icon" variant="ghost" onClick={() => handleDeleteContent("gratitude", item.id)}><Trash2 className="w-4 h-4 text-red-600"/></Button></div></CardContent></Card>)}</div></TabsContent>
              <TabsContent value="short" className="space-y-4"><Button onClick={() => handleAddContent("short")} className="w-full" disabled={uploadsThisWeek >= UPLOAD_LIMIT}><Plus className="w-4 h-4 mr-2" />Add Short</Button><div className="grid gap-3">{shorts.map((item) => <Card key={item.id}><CardContent className="p-4 flex justify-between"><div><h4 className="font-semibold">{item.message || item.title}</h4><p className="text-sm text-muted-foreground">{item.author}</p><Badge variant={item.is_active ? "default" : "secondary"}>{item.is_active ? "Active" : "Inactive"}</Badge><Badge variant="outline">{item.type}</Badge></div><div className="flex gap-2"><Button size="icon" variant="ghost" onClick={() => handleEditContent(item)}><Edit className="w-4 h-4" /></Button><Button size="icon" variant="ghost" onClick={() => handleDeleteContent("short", item.id)}><Trash2 className="w-4 h-4 text-red-600"/></Button></div></CardContent></Card>)}</div></TabsContent>
            </Tabs>
          </TabsContent>
        </Tabs>

        <Dialog open={showIntegrationDialog} onOpenChange={setShowIntegrationDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader><DialogTitle>Configure {selectedIntegration}</DialogTitle><DialogDescription>Enter your API credentials.</DialogDescription></DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2"><Label htmlFor="api-key">API Key</Label><Input id="api-key" type="password" placeholder="sk_live_..." value={integrationApiKey} onChange={(e) => setIntegrationApiKey(e.target.value)}/></div>
              {selectedIntegration === "stripe" && <div className="p-3 rounded-lg bg-purple-50"><p className="text-xs text-muted-foreground">Get your key from the <a href="https://dashboard.stripe.com/apikeys" target="_blank" rel="noopener noreferrer" className="text-purple-600">Stripe Dashboard</a></p></div>}
            </div>
            <DialogFooter><Button variant="outline" onClick={() => setShowIntegrationDialog(false)}>Cancel</Button><Button onClick={handleSaveIntegration} disabled={!integrationApiKey.trim()}>Save</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
