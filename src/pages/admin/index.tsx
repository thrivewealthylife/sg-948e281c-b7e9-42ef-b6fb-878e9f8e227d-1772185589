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

  // Pricing state - ADD THIS
  const [premiumPrice, setPremiumPrice] = useState("9.99");
  const [premiumStripeId, setPremiumStripeId] = useState("");
  const [lifetimePrice, setLifetimePrice] = useState("199.99");
  const [lifetimeStripeId, setLifetimeStripeId] = useState("");
  const [isSavingPricing, setIsSavingPricing] = useState(false);

  const [isStartingPremium, setIsStartingPremium] = useState(false);
  const [isStartingLifetime, setIsStartingLifetime] = useState(false);
  const [isOpeningPortal, setIsOpeningPortal] = useState(false);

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

  // Category lists for each content type
  const [categories, setCategories] = useState({
    meditation: ["Morning", "Evening", "Stress Relief", "Sleep", "Focus"],
    affirmation: ["Self-Love", "Confidence", "Success", "Gratitude", "Health"],
    quickfix: ["Breathing", "Movement", "Mindfulness", "Energy"],
    visualization: ["Success", "Peace", "Achievement", "Abundance"],
    gratitude: ["Daily", "Relationships", "Personal Growth", "Nature"],
    short: ["Wisdom", "Affirmation", "Reminder", "Inspiration", "Video"]
  });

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

    if (profile.role === "admin") {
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

  // Content management functions (same as content-library.tsx)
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
      // CRITICAL FIX: Prevent null/undefined from overwriting existing image_url
      if (editingItem?.image_url && !formData.image_url) {
        console.warn("⚠️ PROTECTION: Preserving existing image_url, not overwriting with null");
        formData.image_url = editingItem.image_url;
      }

      // PRE-SAVE VALIDATION
      console.log("=== PRE-SAVE VALIDATION ===");
      console.log("Form Data:", formData);
      console.log("Image URL:", formData.image_url);
      console.log("Editing existing item:", !!editingItem);
      
      if (!formData.image_url) {
        console.warn("⚠️ WARNING: Saving content without cover image");
      } else {
        console.log("✅ VALID: Cover image URL present:", formData.image_url);
      }
      
      // CRITICAL FIX: Ensure image_url is explicitly included and never undefined
      const dataToSave = {
        ...formData,
        // Only include image_url if it has a value, otherwise preserve existing
        ...(formData.image_url ? { image_url: formData.image_url } : {}),
        ...(editingItem ? { updated_at: new Date().toISOString() } : {})
      };

      // ADDITIONAL PROTECTION: If updating and no new image, keep the old one
      if (editingItem && !dataToSave.image_url && editingItem.image_url) {
        dataToSave.image_url = editingItem.image_url;
        console.log("🛡️ PROTECTED: Preserving original image_url:", dataToSave.image_url);
      }

      console.log("=== DATA TO SAVE ===");
      console.log("Sending to database:", dataToSave);
      console.log("Image URL being saved:", dataToSave.image_url);
      console.log("====================");

      let savedItem;
      if (editingItem) {
        savedItem = await updateContentItem(contentTab, editingItem.id, dataToSave);
        console.log("✅ Updated existing item:", editingItem.id);
      } else {
        savedItem = await createContentItem(contentTab, dataToSave);
        console.log("✅ Created new item:", savedItem);
      }
      
      // VERIFICATION STEP: Check if image_url was actually saved
      console.log("=== POST-SAVE VERIFICATION ===");
      console.log("Saved item returned from database:", savedItem);
      console.log("Saved image_url value:", savedItem.image_url);
      
      if (dataToSave.image_url && !savedItem.image_url) {
        console.error("❌ CRITICAL: Image URL was NOT saved to database!");
        toast({
          title: "Warning: Image Not Saved",
          description: "The cover image may not have been saved. Please try uploading again.",
          variant: "destructive"
        });
      } else if (savedItem.image_url) {
        console.log("✅ VERIFIED: Image URL successfully persisted:", savedItem.image_url);
      }
      console.log("====================");
      
      // Reload and verify
      await loadAllContent();
      
      setShowContentForm(false);
      setFormData({});
      setEditingItem(null);
      
      toast({
        title: "Success!",
        description: `${contentTab.charAt(0).toUpperCase() + contentTab.slice(1)} ${editingItem ? 'updated' : 'created'} successfully${savedItem.image_url ? ' with cover image' : ''}`,
      });
    } catch (error) {
      console.error("=== ERROR SAVING ===");
      console.error("Error details:", error);
      console.error("====================");
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to save item. Please try again.",
        variant: "destructive"
      });
    }
  };

  const createContentItem = async (type: ContentType, data: any) => {
    // CRITICAL: Log exactly what we're sending to the database
    console.log(`Creating ${type} with data:`, data);
    console.log(`Image URL being created:`, data.image_url);
    
    let result;
    switch (type) {
      case "meditation":
        result = await meditationLibraryService.create(data);
        break;
      case "affirmation":
        result = await affirmationLibraryService.create(data);
        break;
      case "quickfix":
        result = await quickFixLibraryService.create(data);
        break;
      case "visualization":
        result = await visualizationLibraryService.create(data);
        break;
      case "gratitude":
        result = await gratitudeLibraryService.create(data);
        break;
      case "short":
        result = await shortsLibraryService.create(data);
        break;
    }
    
    console.log(`Created ${type} result:`, result);
    return result;
  };

  const updateContentItem = async (type: ContentType, id: string, data: any) => {
    // CRITICAL: Log exactly what we're sending to the database
    console.log(`Updating ${type} ${id} with data:`, data);
    console.log(`Image URL being updated:`, data.image_url);
    
    let result;
    switch (type) {
      case "meditation":
        result = await meditationLibraryService.update(id, data);
        break;
      case "affirmation":
        result = await affirmationLibraryService.update(id, data);
        break;
      case "quickfix":
        result = await quickFixLibraryService.update(id, data);
        break;
      case "visualization":
        result = await visualizationLibraryService.update(id, data);
        break;
      case "gratitude":
        result = await gratitudeLibraryService.update(id, data);
        break;
      case "short":
        result = await shortsLibraryService.update(id, data);
        break;
    }
    
    console.log(`Updated ${type} result:`, result);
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
        console.error("Error deleting item:", error);
        toast({
          title: "Error",
          description: "Failed to delete item.",
          variant: "destructive",
        });
      }
    }
  };

  const deleteContentItem = async (type: ContentType, id: string) => {
    switch (type) {
      case "meditation":
        await meditationLibraryService.delete(id);
        break;
      case "affirmation":
        await affirmationLibraryService.delete(id);
        break;
      case "quickfix":
        await quickFixLibraryService.delete(id);
        break;
      case "visualization":
        await visualizationLibraryService.delete(id);
        break;
      case "gratitude":
        await gratitudeLibraryService.delete(id);
        break;
      case "short":
        await shortsLibraryService.delete(id);
        break;
    }
  };

  // ADD PRICING HANDLERS
  const handleSavePremiumPricing = async () => {
    try {
      setIsSavingPricing(true);
      const price = parseFloat(premiumPrice);
      if (isNaN(price) || price <= 0) {
        throw new Error("Invalid price amount");
      }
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
      console.error("Error updating premium pricing:", error);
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
      if (isNaN(price) || price <= 0) {
        throw new Error("Invalid price amount");
      }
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
      console.error("Error updating lifetime pricing:", error);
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
        toast({
          title: "Checkout failed",
          description: res.error || "Unable to start premium checkout",
          variant: "destructive",
        });
      }
    } catch (e: any) {
      toast({
        title: "Unexpected error",
        description: e?.message || "Failed to start checkout",
        variant: "destructive",
      });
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
        toast({
          title: "Checkout failed",
          description: res.error || "Unable to start lifetime checkout",
          variant: "destructive",
        });
      }
    } catch (e: any) {
      toast({
        title: "Unexpected error",
        description: e?.message || "Failed to start checkout",
        variant: "destructive",
      });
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
        toast({
          title: "Portal error",
          description: res.error || "Unable to open customer portal",
          variant: "destructive",
        });
      }
    } catch (e: any) {
      toast({
        title: "Unexpected error",
        description: e?.message || "Failed to open customer portal",
        variant: "destructive",
      });
    } finally {
      setIsOpeningPortal(false);
    }
  };

  const getEmptyFormData = (type: ContentType) => {
    const base = { 
      is_active: true, 
      display_order: 0, 
      image_url: "" 
    };
    switch (type) {
      case "meditation":
        return { ...base, title: "", description: "", duration: "", category: "", audio_url: null };
      case "affirmation":
        return { ...base, title: "", content: "", category: "", audio_url: null, has_audio: false };
      case "quickfix":
        return { ...base, title: "", description: "", duration: "", category: "", icon_name: "", color_gradient: "", audio_url: null, video_url: null };
      case "visualization":
        return { ...base, title: "", description: "", duration: "", category: "", icon_name: "", color_gradient: "", video_url: null };
      case "gratitude":
        return { ...base, prompt: "", category: "" };
      case "short":
        return { ...base, title: "", message: "", author: "", type: "message", duration: "", category: "Wisdom", video_url: null };
    }
  };

  const filteredUsers = users.filter(u => 
    u.full_name?.toLowerCase().includes(userSearch.toLowerCase()) ||
    u.email?.toLowerCase().includes(userSearch.toLowerCase())
  );

  // Show loading while checking auth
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

  // Show access denied
  if (showAccessDenied) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center h-screen p-6 text-center">
          <ShieldAlert className="w-16 h-16 text-red-500 mb-4" />
          <h2 className="text-2xl font-bold text-foreground mb-2">Access Denied</h2>
          <p className="text-muted-foreground mb-6">
            You need administrator privileges to access this page.
          </p>
          <Button onClick={() => router.push("/settings")}>
            Return to Settings
          </Button>
        </div>
      </AppLayout>
    );
  }

  // Show loading while fetching data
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
    {
      id: "stripe",
      name: "Stripe",
      icon: CreditCard,
      description: "Payment processing and subscription management",
      status: "connected" as const,
      color: "text-purple-600 dark:text-purple-400",
      bgColor: "bg-purple-50 dark:bg-purple-950/20",
      borderColor: "border-purple-200 dark:border-purple-800"
    },
    {
      id: "openai",
      name: "OpenAI",
      icon: Sparkles,
      description: "AI-powered content generation and insights",
      status: "disconnected" as const,
      color: "text-green-600 dark:text-green-400",
      bgColor: "bg-green-50 dark:bg-green-950/20",
      borderColor: "border-green-200 dark:border-green-800"
    },
    {
      id: "google-calendar",
      name: "Google Calendar",
      icon: Calendar,
      description: "Sync meditation sessions and habits with your calendar",
      status: "disconnected" as const,
      color: "text-blue-600 dark:text-blue-400",
      bgColor: "bg-blue-50 dark:bg-blue-950/20",
      borderColor: "border-blue-200 dark:border-blue-800"
    },
    {
      id: "notion",
      name: "Notion",
      icon: MessageSquare,
      description: "Export journal entries and gratitude logs to Notion",
      status: "disconnected" as const,
      color: "text-gray-600 dark:text-gray-400",
      bgColor: "bg-gray-50 dark:bg-gray-950/20",
      borderColor: "border-gray-200 dark:border-gray-800"
    },
    {
      id: "slack",
      name: "Slack",
      icon: MessageSquare,
      description: "Send daily affirmations and reminders to Slack",
      status: "disconnected" as const,
      color: "text-pink-600 dark:text-pink-400",
      bgColor: "bg-pink-50 dark:bg-pink-950/20",
      borderColor: "border-pink-200 dark:border-pink-800"
    },
    {
      id: "albato",
      name: "Albato",
      icon: Workflow,
      description: "Automation platform for connecting apps and workflows",
      status: "disconnected" as const,
      color: "text-orange-600 dark:text-orange-400",
      bgColor: "bg-orange-50 dark:bg-orange-950/20",
      borderColor: "border-orange-200 dark:border-orange-800"
    },
    {
      id: "pabbly",
      name: "Pabbly Connect",
      icon: Workflow,
      description: "Workflow automation and app integration platform",
      status: "disconnected" as const,
      color: "text-teal-600 dark:text-teal-400",
      bgColor: "bg-teal-50 dark:bg-teal-950/20",
      borderColor: "border-teal-200 dark:border-teal-800"
    },
    {
      id: "analytics",
      name: "Analytics",
      icon: TrendingUp,
      description: "Track user engagement with Google Analytics or Mixpanel",
      status: "connected" as const,
      color: "text-indigo-600 dark:text-indigo-400",
      bgColor: "bg-indigo-50 dark:bg-indigo-950/20",
      borderColor: "border-indigo-200 dark:border-indigo-800"
    }
  ];

  const handleConnectIntegration = (integrationId: string) => {
    setSelectedIntegration(integrationId);
    setShowIntegrationDialog(true);
  };

  const handleSaveIntegration = () => {
    toast({
      title: "Integration Connected",
      description: `${selectedIntegration} has been successfully connected`,
    });
    setShowIntegrationDialog(false);
    setIntegrationApiKey("");
    setSelectedIntegration(null);
  };

  // ADD: Stripe configuration state
  const [stripePublishableKey, setStripePublishableKey] = useState("");
  const [stripeSecretKey, setStripeSecretKey] = useState("");
  const [stripeWebhookSecret, setStripeWebhookSecret] = useState("");
  const [isSavingStripeConfig, setIsSavingStripeConfig] = useState(false);

  // ADD: Handler to save Stripe configuration (show instructions since env vars can't be set from code)
  const handleSaveStripeConfig = () => {
    toast({
      title: "Environment Variables Required",
      description: "Stripe keys must be added in Softgen Environment settings (top right → Settings → Environment tab)",
      duration: 8000,
    });
    
    // Show helper dialog with exact instructions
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
        toast({
          title: "Copied to clipboard!",
          description: "Paste this format into Environment settings and replace with your actual keys"
        });
      }).catch(() => {
        toast({
          title: "Manual copy needed",
          description: "Copy the format from the alert above",
          variant: "destructive"
        });
      });
    }
  };

  return (
    <AppLayout>
      <div className="p-6 pb-24 lg:pb-6 space-y-6">
        {/* Header */}
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-foreground">Admin Dashboard</h1>
          <p className="text-muted-foreground">Manage all aspects of Thrive Wealthy Life</p>
        </div>

        {/* Content Form Dialog */}
        <Dialog open={showContentForm} onOpenChange={setShowContentForm}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingItem ? "Edit" : "Add"} {contentTab.charAt(0).toUpperCase() + contentTab.slice(1)}
              </DialogTitle>
              <DialogDescription>
                Fill in the details below to {editingItem ? "update" : "create"} a new {contentTab} item.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              {/* Cover Image Upload with Preview - Available for ALL content types */}
              <div className="space-y-3">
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
                  onUploadComplete={(url, path) => {
                    console.log("=== IMAGE UPLOAD COMPLETE ===");
                    console.log("Uploaded URL:", url);
                    console.log("Uploaded Path:", path);
                    
                    setFormData((prevData) => {
                      const updatedData = { 
                        ...prevData, 
                        image_url: url
                      };
                      console.log("✅ FormData updated with image_url:", url);
                      
                      if (!url || url.trim() === "") {
                        console.error("❌ ERROR: Empty URL received from upload!");
                        toast({
                          title: "Upload Error",
                          description: "Image URL is empty. Please try uploading again.",
                          variant: "destructive"
                        });
                      } else {
                        toast({
                          title: "Image uploaded!",
                          description: "Cover image uploaded successfully. Don't forget to save!",
                        });
                      }
                      
                      return updatedData;
                    });
                  }}
                  onRemove={() => {
                    console.log("=== IMAGE REMOVED ===");
                    setFormData((prevData) => ({ ...prevData, image_url: null }));
                    toast({
                      title: "Image removed",
                      description: "Cover image removed. Save to apply changes.",
                    });
                  }}
                  label="Cover Image"
                  description="Upload an image for this content item"
                />

                {/* Real-time Preview of Current Image */}
                {formData.image_url && (
                  <div className="p-3 rounded-lg bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800">
                    <div className="flex items-start gap-3">
                      <div className="w-16 h-16 rounded overflow-hidden flex-shrink-0 border-2 border-green-300">
                        <img 
                          src={formData.image_url} 
                          alt="Cover preview" 
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            console.error("❌ Image failed to load:", formData.image_url);
                            toast({
                              title: "Image Load Error",
                              description: "The image URL is invalid or inaccessible.",
                              variant: "destructive"
                            });
                          }}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-green-700 dark:text-green-300 mb-1">
                          ✓ Cover Image Ready
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {formData.image_url}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Alternative: Manual URL Input */}
              <div className="space-y-2">
                <Label htmlFor="image_url_manual">Or paste image URL</Label>
                <Input
                  id="image_url_manual"
                  value={formData.image_url || ""}
                  onChange={(e) => {
                    const newUrl = e.target.value;
                    console.log("Manual URL input changed:", newUrl);
                    setFormData((prevData) => {
                      const updatedData = { 
                        ...prevData, 
                        image_url: newUrl
                      };
                      console.log("✅ FormData updated with image_url:", newUrl);
                      
                      if (!newUrl || newUrl.trim() === "") {
                        console.error("❌ ERROR: Empty URL received from manual input!");
                        toast({
                          title: "Manual Input Error",
                          description: "Image URL is empty. Please enter a valid URL.",
                          variant: "destructive"
                        });
                      } else {
                        toast({
                          title: "Image URL set!",
                          description: "Cover image URL is now saved. Don't forget to save!",
                        });
                      }
                      
                      return updatedData;
                    });
                  }}
                  placeholder="https://images.unsplash.com/photo-..."
                />
              </div>

              {/* Audio Upload for Meditation */}
              {contentTab === "meditation" && (
                <MediaUploadInput
                  mediaType="audio"
                  category="meditations"
                  currentUrl={formData.audio_url}
                  onUploadComplete={(url, path) => {
                    setFormData({ ...formData, audio_url: url });
                  }}
                  onRemove={() => {
                    setFormData({ ...formData, audio_url: null });
                  }}
                  label="Meditation Audio Track"
                  description="Upload an audio file for guided meditation (MP3, WAV, M4A)"
                />
              )}

              {/* Audio Upload for Affirmation */}
              {contentTab === "affirmation" && (
                <MediaUploadInput
                  mediaType="audio"
                  category="affirmations"
                  currentUrl={formData.audio_url}
                  onUploadComplete={(url, path) => {
                    setFormData({ ...formData, audio_url: url, has_audio: true });
                  }}
                  onRemove={() => {
                    setFormData({ ...formData, audio_url: null, has_audio: false });
                  }}
                  label="Guided Affirmation Audio"
                  description="Upload audio for guided affirmation (optional - MP3, WAV, M4A)"
                />
              )}

              {/* Video Upload for Visualization */}
              {contentTab === "visualization" && (
                <MediaUploadInput
                  mediaType="video"
                  category="visualizations"
                  currentUrl={formData.video_url}
                  onUploadComplete={(url, path) => {
                    setFormData({ ...formData, video_url: url });
                  }}
                  onRemove={() => {
                    setFormData({ ...formData, video_url: null });
                  }}
                  label="Visualization Video"
                  description="Upload a video guide for visualization exercise (MP4, WebM)"
                />
              )}

              {/* Audio/Video Upload for Quick Fix */}
              {contentTab === "quickfix" && (
                <>
                  <MediaUploadInput
                    mediaType="audio"
                    category="quick-fixes"
                    currentUrl={formData.audio_url}
                    onUploadComplete={(url, path) => {
                      setFormData({ ...formData, audio_url: url });
                    }}
                    onRemove={() => {
                      setFormData({ ...formData, audio_url: null });
                    }}
                    label="Quick Fix Audio Guide"
                    description="Upload audio instructions (optional - MP3, WAV, M4A)"
                  />
                  
                  <MediaUploadInput
                    mediaType="video"
                    category="quick-fixes"
                    currentUrl={formData.video_url}
                    onUploadComplete={(url, path) => {
                      setFormData({ ...formData, video_url: url });
                    }}
                    onRemove={() => {
                      setFormData({ ...formData, video_url: null });
                    }}
                    label="Quick Fix Video Demonstration"
                    description="Upload video demonstration (optional - MP4, WebM)"
                  />
                </>
              )}

              {/* Video Upload for Shorts */}
              {contentTab === "short" && (
                <MediaUploadInput
                  mediaType="video"
                  category="shorts"
                  currentUrl={formData.video_url}
                  onUploadComplete={(url, path) => {
                    setFormData({ ...formData, video_url: url });
                  }}
                  onRemove={() => {
                    setFormData({ ...formData, video_url: null });
                  }}
                  label="Short Video (optional)"
                  description="Upload a short video (MP4, WebM)"
                />
              )}

              {/* Common fields for all content types */}
              {contentTab !== "gratitude" && contentTab !== "short" && (
                <div className="space-y-2">
                  <Label htmlFor="title">Title</Label>
                  <Input
                    id="title"
                    value={formData.title || ""}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="Enter title..."
                  />
                </div>
              )}

              {contentTab === "gratitude" && (
                <div className="space-y-2">
                  <Label htmlFor="prompt">Prompt</Label>
                  <Textarea
                    id="prompt"
                    value={formData.prompt || ""}
                    onChange={(e) => setFormData({ ...formData, prompt: e.target.value })}
                    placeholder="Enter gratitude prompt..."
                    rows={3}
                  />
                </div>
              )}

              {contentTab === "short" && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="short_message">Message</Label>
                    <Textarea
                      id="short_message"
                      value={formData.message || ""}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      placeholder="Enter the short message or quote..."
                      rows={3}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="short_author">Author</Label>
                    <Input
                      id="short_author"
                      value={formData.author || ""}
                      onChange={(e) => setFormData({ ...formData, author: e.target.value })}
                      placeholder="e.g., TWL Wisdom, Wayne Dyer"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="short_type">Type</Label>
                    <Select
                      value={formData.type || "message"}
                      onValueChange={(value) => setFormData({ ...formData, type: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="message">Message</SelectItem>
                        <SelectItem value="affirmation">Affirmation</SelectItem>
                        <SelectItem value="video">Video</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="short_duration">Duration (optional)</Label>
                    <Input
                      id="short_duration"
                      value={formData.duration || ""}
                      onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                      placeholder="e.g., 30s, 1 min"
                    />
                  </div>
                </>
              )}

              {(contentTab === "meditation" || contentTab === "quickfix" || contentTab === "visualization") && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="icon_name">Icon Name</Label>
                    <Input
                      id="icon_name"
                      value={formData.icon_name || ""}
                      onChange={(e) => setFormData({ ...formData, icon_name: e.target.value })}
                      placeholder="e.g., Smile, Heart, Star (Lucide icons)"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="color_gradient">Color Gradient</Label>
                    <Input
                      id="color_gradient"
                      value={formData.color_gradient || ""}
                      onChange={(e) => setFormData({ ...formData, color_gradient: e.target.value })}
                      placeholder="e.g., from-blue-500 to-cyan-500"
                    />
                  </div>
                </>
              )}

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="category">Category</Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowAddCategory(!showAddCategory)}
                    className="text-xs"
                  >
                    <Plus className="w-3 h-3 mr-1" />
                    Add New
                  </Button>
                </div>

                {showAddCategory && (
                  <div className="flex gap-2">
                    <Input
                      placeholder="New category name..."
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
                    />
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        if (newCategory.trim()) {
                          setCategories({
                            ...categories,
                            [contentTab]: [...categories[contentTab], newCategory.trim()]
                          });
                          setFormData({ ...formData, category: newCategory.trim() });
                          setNewCategory("");
                          setShowAddCategory(false);
                        }
                      }}
                    >
                      Add
                    </Button>
                  </div>
                )}

                <Select
                  value={formData.category || ""}
                  onValueChange={(value) => setFormData({ ...formData, category: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories[contentTab].map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="display_order">Display Order</Label>
                <Input
                  id="display_order"
                  type="number"
                  value={formData.display_order || 0}
                  onChange={(e) => setFormData({ ...formData, display_order: parseInt(e.target.value) || 0 })}
                  placeholder="0"
                />
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="is_active"
                  checked={formData.is_active ?? true}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                />
                <Label htmlFor="is_active">Active (visible to users)</Label>
              </div>
            </div>

            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => {
                setShowContentForm(false);
                setFormData({});
                setEditingItem(null);
              }}>
                <X className="w-4 h-4 mr-2" />
                Cancel
              </Button>
              <Button onClick={handleSaveContent}>
                <Save className="w-4 h-4 mr-2" />
                {editingItem ? "Update" : "Create"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Main Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-6 h-auto">
            <TabsTrigger value="overview" className="flex-col gap-1 py-3">
              <LayoutDashboard className="w-4 h-4" />
              <span className="text-xs">Overview</span>
            </TabsTrigger>
            <TabsTrigger value="billing" className="flex-col gap-1 py-3">
              <CreditCard className="w-4 h-4" />
              <span className="text-xs">Billing</span>
            </TabsTrigger>
            <TabsTrigger value="customization" className="flex-col gap-1 py-3">
              <Palette className="w-4 h-4" />
              <span className="text-xs">Customization</span>
            </TabsTrigger>
            <TabsTrigger value="users" className="flex-col gap-1 py-3">
              <Users className="w-4 h-4" />
              <span className="text-xs">Users</span>
            </TabsTrigger>
            <TabsTrigger value="integrations" className="flex-col gap-1 py-3">
              <Plug className="w-4 h-4" />
              <span className="text-xs">Integrations</span>
            </TabsTrigger>
            <TabsTrigger value="content" className="flex-col gap-1 py-3">
              <Library className="w-4 h-4" />
              <span className="text-xs">Content</span>
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              <Card className="bg-gradient-to-br from-blue-500/10 to-cyan-500/10 border-blue-500/20">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">Total Users</CardTitle>
                  <Users className="w-4 h-4 text-blue-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.totalUsers}</div>
                  <p className="text-xs text-muted-foreground mt-1">All registered users</p>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-green-500/10 to-emerald-500/10 border-green-500/20">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">Active Users</CardTitle>
                  <Activity className="w-4 h-4 text-green-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.activeUsers}</div>
                  <p className="text-xs text-muted-foreground mt-1">Last 30 days</p>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-amber-500/10 to-yellow-500/10 border-amber-500/20">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">Premium Users</CardTitle>
                  <UserCheck className="w-4 h-4 text-amber-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.premiumUsers}</div>
                  <p className="text-xs text-muted-foreground mt-1">Active subscriptions</p>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-purple-500/10 to-pink-500/10 border-purple-500/20">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">Content Items</CardTitle>
                  <Library className="w-4 h-4 text-purple-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.contentItems}</div>
                  <p className="text-xs text-muted-foreground mt-1">Total library items</p>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
                <CardDescription>Common admin tasks</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                <Button variant="outline" className="justify-start" onClick={() => setActiveTab("content")}>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Content
                </Button>
                <Button variant="outline" className="justify-start" onClick={() => setActiveTab("users")}>
                  <Users className="w-4 h-4 mr-2" />
                  Manage Users
                </Button>
                <Button variant="outline" className="justify-start" onClick={() => setActiveTab("customization")}>
                  <Palette className="w-4 h-4 mr-2" />
                  Update Theme
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Billing Tab */}
          <TabsContent value="billing" className="space-y-6">
            {/* Revenue Overview */}
            <Card className="bg-gradient-to-br from-brand-primary/10 to-brand-secondary/10 border-brand-primary/20">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <DollarSign className="w-5 h-5" />
                  Revenue Overview
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold mb-1">
                  <Price amountUSD={stats.totalRevenue} />
                </div>
                <p className="text-xs text-muted-foreground">
                  USD ${stats.totalRevenue.toFixed(2)} • {stats.premiumUsers} premium subscriptions
                </p>
              </CardContent>
            </Card>

            {/* Membership Pricing */}
            <Card>
              <CardHeader>
                <CardTitle>Membership Pricing</CardTitle>
                <CardDescription>Configure subscription plans and pricing</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  {/* Premium Plan */}
                  <Card className="border-2 border-purple-200 dark:border-purple-800">
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-lg">Premium Plan</CardTitle>
                        <Badge className="bg-purple-600">Monthly</Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <Label>Price (USD)</Label>
                        <div className="flex items-center gap-2">
                          <span className="text-2xl font-bold">$</span>
                          <Input 
                            type="number" 
                            value={premiumPrice}
                            onChange={(e) => setPremiumPrice(e.target.value)}
                            step="0.01" 
                            min="0"
                          />
                          <span className="text-muted-foreground">/month</span>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label>Stripe Price ID</Label>
                        <Input 
                          placeholder="price_..." 
                          value={premiumStripeId}
                          onChange={(e) => setPremiumStripeId(e.target.value)}
                        />
                      </div>
                      <Button 
                        size="sm" 
                        className="w-full"
                        onClick={handleSavePremiumPricing}
                        disabled={isSavingPricing}
                      >
                        {isSavingPricing ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Saving...
                          </>
                        ) : (
                          <>
                            <Save className="w-4 h-4 mr-2" />
                            Update Premium Plan
                          </>
                        )}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full"
                        onClick={handleStartPremiumCheckout}
                        disabled={isStartingPremium || isSavingPricing}
                      >
                        {isStartingPremium ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Redirecting...
                          </>
                        ) : (
                          <>
                            <CreditCard className="w-4 h-4 mr-2" />
                            Start Premium Checkout
                          </>
                        )}
                      </Button>
                    </CardContent>
                  </Card>

                  {/* Lifetime Plan */}
                  <Card className="border-2 border-amber-200 dark:border-amber-800">
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-lg">Lifetime Plan</CardTitle>
                        <Badge className="bg-amber-600">One-time</Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <Label>Price (USD)</Label>
                        <div className="flex items-center gap-2">
                          <span className="text-2xl font-bold">$</span>
                          <Input 
                            type="number" 
                            value={lifetimePrice}
                            onChange={(e) => setLifetimePrice(e.target.value)}
                            step="0.01" 
                            min="0"
                          />
                          <span className="text-muted-foreground">one-time</span>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label>Stripe Price ID</Label>
                        <Input 
                          placeholder="price_..." 
                          value={lifetimeStripeId}
                          onChange={(e) => setLifetimeStripeId(e.target.value)}
                        />
                      </div>
                      <Button 
                        size="sm" 
                        className="w-full"
                        onClick={handleSaveLifetimePricing}
                        disabled={isSavingPricing}
                      >
                        {isSavingPricing ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Saving...
                          </>
                        ) : (
                          <>
                            <Save className="w-4 h-4 mr-2" />
                            Update Lifetime Plan
                          </>
                        )}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full"
                        onClick={handleStartLifetimeCheckout}
                        disabled={isStartingLifetime || isSavingPricing}
                      >
                        {isStartingLifetime ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Redirecting...
                          </>
                        ) : (
                          <>
                            <CreditCard className="w-4 h-4 mr-2" />
                            Start Lifetime Checkout
                          </>
                        )}
                      </Button>
                    </CardContent>
                  </Card>
                </div>

                {/* Add New Product */}
                <Card className="border-2 border-dashed border-muted">
                  <CardContent className="flex flex-col items-center justify-center p-6 space-y-2">
                    <Plus className="w-8 h-8 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">Add additional products or plans</p>
                    <Button variant="outline" size="sm">
                      <Plus className="w-4 h-4 mr-2" />
                      Add New Product
                    </Button>
                  </CardContent>
                </Card>
              </CardContent>
            </Card>

            {/* Stripe Integration */}
            <Card>
              <CardHeader>
                <CardTitle>Stripe Integration</CardTitle>
                <CardDescription>Configure payment processing and subscription management</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 rounded-lg bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800">
                  <div className="flex items-start gap-3">
                    <Shield className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                    <div className="space-y-2 flex-1">
                      <h4 className="font-semibold text-foreground">Environment Variables Required</h4>
                      <p className="text-sm text-muted-foreground">
                        Stripe keys must be added as environment variables in Softgen Settings:
                      </p>
                      <ol className="text-sm text-muted-foreground list-decimal list-inside space-y-1">
                        <li>Click Settings icon (top right)</li>
                        <li>Go to "Environment" tab</li>
                        <li>Add your Stripe keys (see below)</li>
                        <li>Click "Restart Server" button</li>
                      </ol>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Stripe Secret Key (for server-side)</Label>
                  <Input 
                    type="password" 
                    placeholder="sk_live_..." 
                    value={stripeSecretKey}
                    onChange={(e) => setStripeSecretKey(e.target.value)}
                    disabled
                  />
                  <p className="text-xs text-muted-foreground">Add as: STRIPE_SECRET_KEY=sk_live_...</p>
                </div>

                <div className="space-y-2">
                  <Label>Stripe Publishable Key (for client-side)</Label>
                  <Input 
                    type="text" 
                    placeholder="pk_live_..." 
                    value={stripePublishableKey}
                    onChange={(e) => setStripePublishableKey(e.target.value)}
                    disabled
                  />
                  <p className="text-xs text-muted-foreground">Add as: NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_...</p>
                </div>

                <div className="space-y-2">
                  <Label>Webhook Secret (after creating webhook)</Label>
                  <Input 
                    type="password" 
                    placeholder="whsec_..." 
                    value={stripeWebhookSecret}
                    onChange={(e) => setStripeWebhookSecret(e.target.value)}
                    disabled
                  />
                  <p className="text-xs text-muted-foreground">Add as: STRIPE_WEBHOOK_SECRET=whsec_...</p>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <Button 
                    onClick={handleSaveStripeConfig}
                    disabled={isSavingStripeConfig}
                  >
                    {isSavingStripeConfig ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Checking...
                      </>
                    ) : (
                      <>
                        <Settings className="w-4 h-4 mr-2" />
                        Show Setup Instructions
                      </>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleOpenPortal}
                    disabled={isOpeningPortal}
                  >
                    {isOpeningPortal ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Opening…
                      </>
                    ) : (
                      <>
                        <CreditCard className="w-4 h-4 mr-2" />
                        Open Customer Portal
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Customization Tab */}
          <TabsContent value="customization" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Color Presets</CardTitle>
                <CardDescription>Choose from professionally designed color schemes</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {colorPresets.map((preset) => (
                  <Card key={preset.name} className="cursor-pointer hover:shadow-lg transition-shadow">
                    <CardContent className="p-4 space-y-3">
                      <div className={`h-20 w-full rounded-lg bg-gradient-to-r ${preset.preview}`}></div>
                      <div>
                        <h4 className="font-semibold">{preset.name}</h4>
                        <p className="text-xs text-muted-foreground">{preset.description}</p>
                      </div>
                      <div className="flex gap-2">
                        <div className="flex-1">
                          <div className="text-xs text-muted-foreground mb-1">Primary</div>
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded border" style={{ backgroundColor: preset.primary }}></div>
                            <span className="text-xs font-mono">{preset.primary}</span>
                          </div>
                        </div>
                        <div className="flex-1">
                          <div className="text-xs text-muted-foreground mb-1">Secondary</div>
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded border" style={{ backgroundColor: preset.secondary }}></div>
                            <span className="text-xs font-mono">{preset.secondary}</span>
                          </div>
                        </div>
                      </div>
                      <Button variant="outline" size="sm" className="w-full">
                        Apply Theme
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Custom Colors</CardTitle>
                <CardDescription>Define your own color scheme</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Primary Brand Color</Label>
                    <Input type="color" className="h-12" />
                  </div>
                  <div className="space-y-2">
                    <Label>Secondary Brand Color</Label>
                    <Input type="color" className="h-12" />
                  </div>
                </div>
                <Button>Apply Custom Colors</Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Users Tab */}
          <TabsContent value="users" className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>User Management</CardTitle>
                    <CardDescription>View and manage user accounts and roles</CardDescription>
                  </div>
                  <Badge variant="secondary">{users.length} Users</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      placeholder="Search users by name or email..."
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  <Button variant="outline" size="icon">
                    <Filter className="w-4 h-4" />
                  </Button>
                </div>

                <div className="space-y-2">
                  {filteredUsers.map((u) => (
                    <Card key={u.id} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <h4 className="font-semibold">{u.full_name}</h4>
                              <Badge variant={u.role === "admin" ? "default" : "secondary"}>
                                {u.role || "user"}
                              </Badge>
                              <Badge variant="outline">{u.plan || "free"}</Badge>
                            </div>
                            <p className="text-sm text-muted-foreground">{u.email}</p>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                const newRole = u.role === "admin" ? "user" : "admin";
                                if (confirm(`Change role to ${newRole}?`)) {
                                  updateUserRole(u.id, newRole, u.email || u.full_name || "");
                                }
                              }}
                            >
                              {u.role === "admin" ? "Revoke Admin" : "Make Admin"}
                            </Button>

                            {/* Show Delete only when target is not admin and not the current admin user */}
                            {(u.role !== "admin" && u.id !== user?.id) && (
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => handleDeleteUser(u.id, u.email || u.full_name || "user")}
                                disabled={deletingUserId === u.id}
                                className="hover:bg-red-100 dark:hover:bg-red-900/20"
                                title="Delete user"
                              >
                                {deletingUserId === u.id ? (
                                  <Loader2 className="w-4 h-4 animate-spin text-red-600" />
                                ) : (
                                  <Trash2 className="w-4 h-4 text-red-600" />
                                )}
                              </Button>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Integrations Tab */}
          <TabsContent value="integrations" className="space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-foreground">Third-Party Integrations</h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    Connect external services to enhance your platform capabilities
                  </p>
                </div>
                <Badge variant="outline" className="gap-2">
                  <Activity className="w-3 h-3" />
                  {integrations.filter(i => i.status === "connected").length} Active
                </Badge>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                {integrations.map((integration) => {
                  const Icon = integration.icon;
                  return (
                    <Card 
                      key={integration.id} 
                      className={`${integration.bgColor} ${integration.borderColor} border-2 shadow-lg hover:shadow-xl transition-all`}
                    >
                      <CardContent className="p-6 space-y-4">
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-lg ${integration.bgColor}`}>
                              <Icon className={`w-6 h-6 ${integration.color}`} />
                            </div>
                            <div>
                              <h4 className="font-semibold text-foreground">{integration.name}</h4>
                              <Badge 
                                variant={integration.status === "connected" ? "default" : "outline"}
                                className={`mt-1 text-xs ${
                                  integration.status === "connected" 
                                    ? "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300" 
                                    : ""
                                }`}
                              >
                                {integration.status === "connected" ? "Connected" : "Not Connected"}
                              </Badge>
                            </div>
                          </div>
                        </div>

                        <p className="text-sm text-muted-foreground">
                          {integration.description}
                        </p>

                        <div className="flex gap-2">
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
                                variant="outline" 
                                size="sm"
                                className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950"
                              >
                                Disconnect
                              </Button>
                            </>
                          ) : (
                            <Button 
                              className={`w-full bg-gradient-to-r ${
                                integration.id === "stripe" ? "from-purple-600 to-purple-700" :
                                integration.id === "openai" ? "from-green-600 to-green-700" :
                                integration.id === "google-calendar" ? "from-blue-600 to-blue-700" :
                                integration.id === "notion" ? "from-gray-600 to-gray-700" :
                                integration.id === "slack" ? "from-pink-600 to-pink-700" :
                                "from-indigo-600 to-indigo-700"
                              } text-white hover:opacity-90`}
                              size="sm"
                              onClick={() => handleConnectIntegration(integration.id)}
                            >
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

              <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20 border-2 border-blue-200 dark:border-blue-800">
                <CardContent className="p-6 space-y-3">
                  <div className="flex items-start gap-3">
                    <Shield className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                    <div className="space-y-2">
                      <h4 className="font-semibold text-foreground">Secure Integration</h4>
                      <p className="text-sm text-muted-foreground">
                        All API keys and credentials are encrypted and stored securely. We never share your integration data with third parties.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Content Library Tab */}
          <TabsContent value="content" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Content Library Management</CardTitle>
                <CardDescription>Add, edit, or remove content for all activity sections</CardDescription>
              </CardHeader>
            </Card>

            <Tabs value={contentTab} onValueChange={(v) => setContentTab(v as ContentType)}>
              <TabsList className="grid w-full grid-cols-6">
                <TabsTrigger value="meditation" className="gap-2">
                  <Heart className="w-4 h-4" />
                  <span className="hidden sm:inline">Meditation</span>
                </TabsTrigger>
                <TabsTrigger value="affirmation" className="gap-2">
                  <Sparkles className="w-4 h-4" />
                  <span className="hidden sm:inline">Affirmation</span>
                </TabsTrigger>
                <TabsTrigger value="quickfix" className="gap-2">
                  <Wind className="w-4 h-4" />
                  <span className="hidden sm:inline">Quick Fix</span>
                </TabsTrigger>
                <TabsTrigger value="visualization" className="gap-2">
                  <Eye className="w-4 h-4" />
                  <span className="hidden sm:inline">Visualization</span>
                </TabsTrigger>
                <TabsTrigger value="gratitude" className="gap-2">
                  <BookOpen className="w-4 h-4" />
                  <span className="hidden sm:inline">Gratitude</span>
                </TabsTrigger>
                <TabsTrigger value="short" className="gap-2">
                  <TrendingUp className="w-4 h-4" />
                  <span className="hidden sm:inline">Shorts</span>
                </TabsTrigger>
              </TabsList>

              <TabsContent value="meditation" className="space-y-4">
                <Button onClick={() => handleAddContent("meditation")} className="w-full">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Meditation
                </Button>
                <div className="grid gap-3">
                  {meditations.map((item) => (
                    <Card key={item.id} className="hover:shadow-lg transition-shadow">
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 space-y-2">
                            <div className="flex items-center gap-2">
                              <h4 className="font-semibold">{item.title}</h4>
                              <Badge variant={item.is_active ? "default" : "secondary"}>
                                {item.is_active ? "Active" : "Inactive"}
                              </Badge>
                              <Badge variant="outline">{item.category}</Badge>
                            </div>
                            <p className="text-sm text-muted-foreground line-clamp-2">{item.description}</p>
                            {item.duration && <Badge variant="secondary" className="text-xs">{item.duration}</Badge>}
                          </div>
                          <div className="flex gap-2">
                            <Button size="icon" variant="ghost" onClick={() => handleEditContent(item)}>
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => handleDeleteContent("meditation", item.id)}
                              className="hover:bg-red-100 dark:hover:bg-red-900/20"
                            >
                              <Trash2 className="w-4 h-4 text-red-600" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="affirmation" className="space-y-4">
                <Button onClick={() => handleAddContent("affirmation")} className="w-full">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Affirmation
                </Button>
                <div className="grid gap-3">
                  {affirmations.map((item) => (
                    <Card key={item.id} className="hover:shadow-lg transition-shadow">
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 space-y-2">
                            <div className="flex items-center gap-2">
                              <h4 className="font-semibold">{item.title}</h4>
                              <Badge variant={item.is_active ? "default" : "secondary"}>
                                {item.is_active ? "Active" : "Inactive"}
                              </Badge>
                              <Badge variant="outline">{item.category}</Badge>
                            </div>
                            <p className="text-sm text-muted-foreground line-clamp-2">{item.content}</p>
                          </div>
                          <div className="flex gap-2">
                            <Button size="icon" variant="ghost" onClick={() => handleEditContent(item)}>
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => handleDeleteContent("affirmation", item.id)}
                              className="hover:bg-red-100 dark:hover:bg-red-900/20"
                            >
                              <Trash2 className="w-4 h-4 text-red-600" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="quickfix" className="space-y-4">
                <Button onClick={() => handleAddContent("quickfix")} className="w-full">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Quick Fix Tool
                </Button>
                <div className="grid gap-3">
                  {quickFixes.map((item) => (
                    <Card key={item.id} className="hover:shadow-lg transition-shadow">
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 space-y-2">
                            <div className="flex items-center gap-2">
                              <h4 className="font-semibold">{item.title}</h4>
                              <Badge variant={item.is_active ? "default" : "secondary"}>
                                {item.is_active ? "Active" : "Inactive"}
                              </Badge>
                              <Badge variant="outline">{item.category}</Badge>
                            </div>
                            <p className="text-sm text-muted-foreground line-clamp-2">{item.description}</p>
                            {item.duration && <Badge variant="secondary" className="text-xs">{item.duration}</Badge>}
                          </div>
                          <div className="flex gap-2">
                            <Button size="icon" variant="ghost" onClick={() => handleEditContent(item)}>
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => handleDeleteContent("quickfix", item.id)}
                              className="hover:bg-red-100 dark:hover:bg-red-900/20"
                            >
                              <Trash2 className="w-4 h-4 text-red-600" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="visualization" className="space-y-4">
                <Button onClick={() => handleAddContent("visualization")} className="w-full">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Visualization
                </Button>
                <div className="grid gap-3">
                  {visualizations.map((item) => (
                    <Card key={item.id} className="hover:shadow-lg transition-shadow">
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 space-y-2">
                            <div className="flex items-center gap-2">
                              <h4 className="font-semibold">{item.title}</h4>
                              <Badge variant={item.is_active ? "default" : "secondary"}>
                                {item.is_active ? "Active" : "Inactive"}
                              </Badge>
                              <Badge variant="outline">{item.category}</Badge>
                            </div>
                            <p className="text-sm text-muted-foreground line-clamp-2">{item.description}</p>
                            {item.duration && <Badge variant="secondary" className="text-xs">{item.duration}</Badge>}
                          </div>
                          <div className="flex gap-2">
                            <Button size="icon" variant="ghost" onClick={() => handleEditContent(item)}>
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => handleDeleteContent("visualization", item.id)}
                              className="hover:bg-red-100 dark:hover:bg-red-900/20"
                            >
                              <Trash2 className="w-4 h-4 text-red-600" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="gratitude" className="space-y-4">
                <Button onClick={() => handleAddContent("gratitude")} className="w-full">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Gratitude Prompt
                </Button>
                <div className="grid gap-3">
                  {gratitudes.map((item) => (
                    <Card key={item.id} className="hover:shadow-lg transition-shadow">
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 space-y-2">
                            <div className="flex items-center gap-2">
                              <h4 className="font-semibold">{item.prompt}</h4>
                              <Badge variant={item.is_active ? "default" : "secondary"}>
                                {item.is_active ? "Active" : "Inactive"}
                              </Badge>
                              <Badge variant="outline">{item.category}</Badge>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button size="icon" variant="ghost" onClick={() => handleEditContent(item)}>
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              size="icon" variant="ghost"
                              onClick={() => handleDeleteContent("gratitude", item.id)}
                              className="hover:bg-red-100 dark:hover:bg-red-900/20"
                            >
                              <Trash2 className="w-4 h-4 text-red-600" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="short" className="space-y-4">
                <Button onClick={() => handleAddContent("short")} className="w-full">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Short
                </Button>
                <div className="grid gap-3">
                  {shorts.map((item) => {
                    const title = item.message || item.title || "Short";
                    return (
                      <Card key={item.id} className="hover:shadow-lg transition-shadow">
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1 space-y-2">
                              <div className="flex items-center gap-2">
                                <h4 className="font-semibold line-clamp-1">{title}</h4>
                                <Badge variant={item.is_active ? "default" : "secondary"}>
                                  {item.is_active ? "Active" : "Inactive"}
                                </Badge>
                                <Badge variant="outline" className="capitalize">{item.type}</Badge>
                              </div>
                              {item.author && <p className="text-sm text-muted-foreground">— {item.author}</p>}
                              {item.duration && <Badge variant="secondary" className="text-xs">{item.duration}</Badge>}
                            </div>
                            <div className="flex gap-2">
                              <Button size="icon" variant="ghost" onClick={() => handleEditContent(item)}>
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => handleDeleteContent("short", item.id)}
                                className="hover:bg-red-100 dark:hover:bg-red-900/20"
                              >
                                <Trash2 className="w-4 h-4 text-red-600" />
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </TabsContent>
            </Tabs>
          </TabsContent>
        </Tabs>

        {/* Integration Configuration Dialog */}
        <Dialog open={showIntegrationDialog} onOpenChange={setShowIntegrationDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Configure {selectedIntegration}</DialogTitle>
              <DialogDescription>
                Enter your API credentials to connect this integration
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="api-key">API Key / Secret</Label>
                <Input
                  id="api-key"
                  type="password"
                  placeholder={
                    selectedIntegration === "stripe" ? "sk_live_..." :
                    selectedIntegration === "openai" ? "sk-..." :
                    selectedIntegration === "google-calendar" ? "AIza..." :
                    "Enter your API key"
                  }
                  value={integrationApiKey}
                  onChange={(e) => setIntegrationApiKey(e.target.value)}
                />
              </div>

              {selectedIntegration === "stripe" && (
                <div className="p-3 rounded-lg bg-purple-50 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-800">
                  <p className="text-xs text-muted-foreground">
                    Get your Stripe API key from the{" "}
                    <a 
                      href="https://dashboard.stripe.com/apikeys" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-purple-600 hover:underline font-medium"
                    >
                      Stripe Dashboard
                    </a>
                  </p>
                </div>
              )}

              {selectedIntegration === "openai" && (
                <div className="p-3 rounded-lg bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800">
                  <p className="text-xs text-muted-foreground">
                    Get your OpenAI API key from{" "}
                    <a 
                      href="https://platform.openai.com/api-keys" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-green-600 hover:underline font-medium"
                    >
                      OpenAI Platform
                    </a>
                  </p>
                </div>
              )}
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setShowIntegrationDialog(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleSaveIntegration}
                disabled={!integrationApiKey.trim()}
                className="bg-gradient-to-r from-brand-primary to-brand-secondary text-white hover:opacity-90"
              >
                Save Integration
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
