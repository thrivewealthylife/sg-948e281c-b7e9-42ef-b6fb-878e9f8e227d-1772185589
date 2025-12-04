import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { 
  Bell,
  Globe,
  Sparkles,
  Check,
  Crown,
  Zap,
  Shield,
  ArrowLeft,
  Settings as SettingsIcon,
  User,
  Lock,
  Trash2,
  Loader2,
  Mail,
  AlertTriangle,
  CreditCard,
  Plug,
  Calendar,
  MessageSquare,
  TrendingUp,
  Activity,
  Link2,
  Mic,
  Volume2,
  Radio
} from "lucide-react";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { useRouter } from "next/router";
import { profileService } from "@/services/profileService";
import { useToast } from "@/hooks/use-toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useI18n } from "@/contexts/I18nContext";
import { BackupRecoveryPanel } from "@/components/BackupRecoveryPanel";
import { hybridTtsService, type TTSPreferences, type TTSProvider, type VoiceGender } from "@/services/hybridTtsService";
import { Slider } from "@/components/ui/slider";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { pricingService } from "@/services/pricingService";
import { Price } from "@/components/Price";
import { ThemeSwitch } from "@/components/ThemeSwitch";

export default function SettingsPage() {
  const { user, profile, refreshProfile, logout, loading: isAuthLoading } = useUniversalAuth();
  const router = useRouter();
  const { toast } = useToast();
  const { lang, setLang } = useI18n();
  const [activeTab, setActiveTab] = useState<string>("profile");
  useEffect(() => {
    const tab = typeof router.query.tab === "string" ? router.query.tab : null;
    if (tab) setActiveTab(tab);
  }, [router.query.tab]);
  
  const [notifications, setNotifications] = useState({
    affirmations: true,
    meditation: true,
    gratitude: true,
    habits: true
  });

  const [apiKey, setApiKey] = useState("");
  
  const [profileForm, setProfileForm] = useState({
    full_name: profile?.full_name || "",
    email: user?.email || ""
  });
  
  const [passwordForm, setPasswordForm] = useState({
    newPassword: "",
    confirmPassword: ""
  });
  
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [isSendingResetEmail, setIsSendingResetEmail] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const [showIntegrationDialog, setShowIntegrationDialog] = useState(false);
  const [selectedIntegration, setSelectedIntegration] = useState<string | null>(null);
  const [integrationApiKey, setIntegrationApiKey] = useState("");

  // ElevenLabs filtering UI state (must be declared before usage below)
  const [showAllEleven, setShowAllEleven] = useState(false);
  const [voicesVersion, setVoicesVersion] = useState(0);
  const [refreshingVoices, setRefreshingVoices] = useState(false);

  // Update profile form when user/profile data loads
  useEffect(() => {
    if (user || profile) {
      setProfileForm({
        full_name: profile?.full_name || "",
        email: user?.email || ""
      });
    }
  }, [user, profile]);

  useEffect(() => {
    if (user) {
      loadTTSPreferences();
    }
  }, [user]);

  const loadTTSPreferences = async () => {
    if (!user) return;
    
    const prefs = await hybridTtsService.getUserTTSPreferences(user.id);
    if (prefs) {
      setTtsPreferences(prefs);
    }
    
    const voices = hybridTtsService.getAvailableVoices();
    setAvailableVoices(voices);

    try {
      await hybridTtsService.fetchElevenLabsVoices(false, false, (prefs?.voiceGender as VoiceGender) || "female");
    } catch {
    }
  };

  const handleTTSPreferenceChange = async (updates: Partial<TTSPreferences>) => {
    if (!user) return;
    
    const newPreferences = { ...ttsPreferences, ...updates };
    setTtsPreferences(newPreferences);
    
    try {
      await hybridTtsService.updateUserTTSPreferences(user.id, newPreferences);
      toast({
        title: "TTS Preferences Updated",
        description: "Your text-to-speech preferences have been saved."
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save TTS preferences",
        variant: "destructive"
      });
    }
  };

  const testTTS = async () => {
    setIsTesting(true);
    const testText = "Hello! This is a test of your text-to-speech settings. I hope you find this voice pleasant and easy to understand.";
    
    try {
      await hybridTtsService.speak(testText, ttsPreferences);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to test TTS voice",
        variant: "destructive"
      });
    } finally {
      setTimeout(() => setIsTesting(false), 2000);
    }
  };

  const refreshElevenVoices = async () => {
    setRefreshingVoices(true);
    try {
      let gender: VoiceGender = "female";
      if (user) {
        const prefs = await hybridTtsService.getUserTTSPreferences(user.id);
        if (prefs?.voiceGender) {
          gender = prefs.voiceGender as VoiceGender;
        }
      }
      await hybridTtsService.fetchElevenLabsVoices(true, showAllEleven, gender);
      setVoicesVersion((v) => v + 1);
      toast({ title: "Voices updated", description: "Loaded latest ElevenLabs voices" });
    } catch {
      toast({ title: "Refresh failed", description: "Could not fetch voices from ElevenLabs", variant: "destructive" });
    } finally {
      setRefreshingVoices(false);
    }
  };

  useEffect(() => {
    if (!user) return;
    (async () => {
      let gender: VoiceGender = "female";
      try {
        const prefs = await hybridTtsService.getUserTTSPreferences(user.id);
        if (prefs?.voiceGender) {
          gender = prefs.voiceGender as VoiceGender;
        }
      } catch {}
      hybridTtsService.fetchElevenLabsVoices(true, showAllEleven, gender)
        .then(() => setVoicesVersion((v) => v + 1))
        .catch(() => {});
    })();
  }, [showAllEleven, user]);

  const getProviderLabel = (provider: TTSProvider) => {
    const tier = profile?.plan || "free";
    const labels: Record<TTSProvider, string> = {
      browser: "Browser TTS (Free)",
      openai: "OpenAI TTS (Premium)",
      "openai-hd": "OpenAI HD (VIP)",
      "elevenlabs": "ElevenLabs (Premium)"
    };
    
    const baseLabel = labels[provider];
    const canUse = canUseProvider(provider);
    
    if (!canUse) {
      if (provider === "openai") return `${baseLabel} - Upgrade Required`;
      if (provider === "openai-hd") return `${baseLabel} - Upgrade Required`;
    }
    
    return baseLabel;
  };

  const canUseProvider = (provider: TTSProvider) => {
    const tier = profile?.plan || "free";
    if (tier === "free") return provider === "browser";
    if (tier === "premium") return provider === "browser" || provider === "openai" || provider === "elevenlabs";
    if (tier === "lifetime") return true; // Lifetime has access to all
    return true; // Default to allow for admin or other roles
  };

  const [ttsPreferences, setTtsPreferences] = useState<TTSPreferences>({
    provider: "browser",
    voiceGender: "female",
    speed: 1.0,
    volume: 1.0
  });
  const [availableVoices, setAvailableVoices] = useState<any[]>([]);
  const [isTesting, setIsTesting] = useState(false);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setIsUpdatingProfile(true);
    try {
      const updatedProfile = await profileService.updateProfile(user.id, {
        full_name: profileForm.full_name,
      });

      if (!updatedProfile) {
        toast({
          title: "Error",
          description: "Failed to update profile. Please try again.",
          variant: "destructive",
        });
        return;
      }

      await refreshProfile();
      toast({
        title: "Success",
        description: "Your profile has been updated successfully",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update profile. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast({
        title: "Error",
        description: "Passwords do not match",
        variant: "destructive"
      });
      return;
    }

    if (passwordForm.newPassword.length < 6) {
      toast({
        title: "Error",
        description: "Password must be at least 6 characters long",
        variant: "destructive"
      });
      return;
    }

    setIsUpdatingPassword(true);
    try {
      const { error } = await profileService.updatePassword(passwordForm.newPassword);

      if (error) {
        toast({
          title: "Error",
          description: error,
          variant: "destructive"
        });
        return;
      }

      setPasswordForm({ newPassword: "", confirmPassword: "" });
      toast({
        title: "Success",
        description: "Your password has been updated successfully"
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update password. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleSendPasswordResetEmail = async () => {
    if (!user?.email) return;

    setIsSendingResetEmail(true);
    try {
      const { error } = await profileService.sendPasswordResetEmail(user.email);

      if (error) {
        toast({
          title: "Error",
          description: error,
          variant: "destructive"
        });
        return;
      }

      toast({
        title: "Email Sent",
        description: "Check your email for password reset instructions"
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to send reset email. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSendingResetEmail(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!user) return;

    setIsDeleting(true);
    try {
      const { error } = await profileService.deleteAccount(user.id);

      if (error) {
        toast({
          title: "Error",
          description: error,
          variant: "destructive"
        });
        setIsDeleting(false);
        return;
      }

      toast({
        title: "Account Deleted",
        description: "Your account has been permanently deleted"
      });

      await logout();
      router.push("/login");
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete account. Please try again.",
        variant: "destructive"
      });
      setIsDeleting(false);
    }
  };

  // Dynamic plan pricing (from Admin membership settings)
  const [premiumAmount, setPremiumAmount] = useState<number | null>(null);
  const [yearlyAmount, setYearlyAmount] = useState<number | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [premium, yearly] = await Promise.all([
          pricingService.getPlanByInterval("premium", "month"),
          pricingService.getPlanByInterval("premium", "year")
        ]);
        setPremiumAmount(premium?.price ?? null);
        setYearlyAmount(yearly?.price ?? null);
      } catch {
        setPremiumAmount(null);
        setYearlyAmount(null);
      }
    })();
  }, []);

  const plans = [
    {
      id: "free",
      name: "Free Plan",
      price: "$0",
      period: "forever",
      description: "Essential tools for your mindset journey",
      features: [
        "Daily Affirmations Library",
        "Guided Meditations (5-20min)",
        "Gratitude Journaling",
        "Progress Tracking Dashboard",
        "Community Support"
      ],
      color: "from-slate-500 to-gray-600",
      buttonText: "Current Plan",
      disabled: true
    },
    {
      id: "premium",
      name: "Monthly Plan",
      price: "", // dynamic
      period: "per month",
      description: "Unlock advanced features and AI-powered insights",
      badge: "Most Popular",
      badgeColor: "bg-brand-primary",
      features: [
        "Everything in Free Plan",
        "Advanced Visualization Sessions",
        "AI Journaling Insights",
        "Vision Board Creator",
        "Habit Tracker with Streaks",
        "Priority Support",
        "Ad-Free Experience",
        "Cloud Sync Across Devices"
      ],
      color: "from-brand-primary to-brand-secondary",
      buttonText: "Upgrade to Monthly",
      disabled: false
    },
    {
      id: "yearly",
      name: "Yearly Plan",
      price: "", // dynamic
      period: "per year",
      description: "Best value - save with annual billing",
      badge: "Best Value",
      badgeColor: "bg-green-600",
      features: [
        "Everything in Free Plan",
        "Advanced Visualization Sessions",
        "AI Journaling Insights",
        "Vision Board Creator",
        "Habit Tracker with Streaks",
        "Priority Support",
        "Ad-Free Experience",
        "Cloud Sync Across Devices",
        "Save 2 months with annual billing"
      ],
      color: "from-green-600 to-emerald-600",
      buttonText: "Upgrade to Yearly",
      disabled: false
    }
  ];

  const isAdmin = profile?.role === "admin" || profile?.role === "owner" || profile?.role === "superadmin";

  return (
    <AppLayout hideTopMenu>
      <div className="p-6 pb-24 lg:pb-6 space-y-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.back()}
            className="hover:bg-muted rounded-lg p-1 -ml-1 transition-colors"
          >
            <ArrowLeft className="w-6 h-6 text-muted-foreground hover:text-foreground transition-colors" />
          </button>
          <div>
            <h1 className="text-3xl font-bold text-foreground">Settings</h1>
            <p className="text-muted-foreground text-sm mt-1">Manage your account and preferences</p>
          </div>
        </div>

        {isAdmin && (
          <Card className="shadow-lg border-2 border-brand-primary/30 bg-gradient-to-br from-brand-primary/5 to-brand-secondary/5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <SettingsIcon className="w-5 h-5 text-brand-primary" />
                Admin Dashboard
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Manage content, users, billing, integrations, and customization
              </p>
              <Button
                onClick={() => router.push("/admin")}
                className="w-full bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white gap-2"
              >
                <Sparkles className="w-4 h-4" />
                Open Admin Dashboard
              </Button>
            </CardContent>
          </Card>
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-5 lg:w-auto lg:inline-grid">
            <TabsTrigger value="profile" className="gap-2">
              <User className="w-4 h-4" />
              <span className="hidden sm:inline">Profile</span>
            </TabsTrigger>
            <TabsTrigger value="notifications" className="gap-2">
              <Bell className="w-4 h-4" />
              <span className="hidden sm:inline">Notifications</span>
            </TabsTrigger>
            <TabsTrigger value="general" className="gap-2">
              <SettingsIcon className="w-4 h-4" />
              <span className="hidden sm:inline">General</span>
            </TabsTrigger>
            <TabsTrigger value="plans" className="gap-2">
              <CreditCard className="w-4 h-4" />
              <span className="hidden sm:inline">Plans</span>
            </TabsTrigger>
            <TabsTrigger value="backup" className="gap-2">
              <Shield className="w-4 h-4" />
              <span className="hidden sm:inline">Backup</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="profile" className="space-y-6 mt-6">
            <Card className="shadow-lg border-2 border-brand-primary/30">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="w-5 h-5 text-brand-primary" />
                  Profile Information
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleUpdateProfile} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="full_name">Full Name</Label>
                    <Input
                      id="full_name"
                      type="text"
                      value={profileForm.full_name}
                      onChange={(e) => setProfileForm({ ...profileForm, full_name: e.target.value })}
                      placeholder="Your name"
                      className="w-full"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address</Label>
                    <Input
                      id="email"
                      type="email"
                      value={profileForm.email}
                      disabled
                      className="w-full bg-muted"
                    />
                    <p className="text-xs text-muted-foreground">
                      Email cannot be changed from here. Please contact support if you need to update your email.
                    </p>
                  </div>

                  <Button
                    type="submit"
                    disabled={isUpdatingProfile || !profileForm.full_name.trim()}
                    className="bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white"
                  >
                    {isUpdatingProfile ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Updating...
                      </>
                    ) : (
                      "Save Changes"
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card className="shadow-lg border-2 border-amber-500/30">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Lock className="w-5 h-5 text-amber-600" />
                  Security & Password
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-3">
                  <h4 className="font-medium text-sm text-foreground">Change Password</h4>
                  <form onSubmit={handleUpdatePassword} className="space-y-3">
                    <div className="space-y-2">
                      <Label htmlFor="new_password">New Password</Label>
                      <Input
                        id="new_password"
                        type="password"
                        value={passwordForm.newPassword}
                        onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                        placeholder="Enter new password"
                        className="w-full"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="confirm_password">Confirm New Password</Label>
                      <Input
                        id="confirm_password"
                        type="password"
                        value={passwordForm.confirmPassword}
                        onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                        placeholder="Confirm new password"
                        className="w-full"
                      />
                    </div>

                    <Button
                      type="submit"
                      disabled={isUpdatingPassword || !passwordForm.newPassword || !passwordForm.confirmPassword}
                      className="bg-amber-600 hover:bg-amber-700 text-white"
                    >
                      {isUpdatingPassword ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Updating...
                        </>
                      ) : (
                        "Update Password"
                      )}
                    </Button>
                  </form>
                </div>

                <div className="pt-4 border-t border-border space-y-3">
                  <h4 className="font-medium text-sm text-foreground">Forgot Your Password?</h4>
                  <p className="text-sm text-muted-foreground">
                    Send a password reset email to {user?.email}
                  </p>
                  <Button
                    onClick={handleSendPasswordResetEmail}
                    disabled={isSendingResetEmail}
                    variant="outline"
                    className="gap-2"
                  >
                    {isSendingResetEmail ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Sending...
                      </>
                    ) : (
                      <>
                        <Mail className="w-4 h-4" />
                        Send Reset Email
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-lg border-2 border-red-500/30 bg-red-50/50 dark:bg-red-950/20">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-red-600 dark:text-red-400">
                  <AlertTriangle className="w-5 h-5" />
                  Danger Zone
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <h4 className="font-medium text-sm text-foreground">Delete Account</h4>
                  <p className="text-sm text-muted-foreground">
                    Once you delete your account, there is no going back. All your data, progress, and settings will be permanently removed.
                  </p>
                </div>
                <Button
                  onClick={() => setShowDeleteDialog(true)}
                  variant="destructive"
                  className="gap-2"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete My Account
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="notifications" className="space-y-6 mt-6">
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="w-5 h-5" />
                  Notification Preferences
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {[
                  { key: "affirmations" as const, label: "Daily Affirmations", description: "Receive daily affirmation reminders" },
                  { key: "meditation" as const, label: "Meditation Reminders", description: "Get reminded to meditate" },
                  { key: "gratitude" as const, label: "Gratitude Prompts", description: "Evening gratitude reminders" },
                  { key: "habits" as const, label: "Habit Tracking", description: "Daily habit completion reminders" }
                ].map((item, index, array) => (
                  <div 
                    key={item.key}
                    className={`flex items-center justify-between py-3 ${
                      index < array.length - 1 ? "border-b border-border" : ""
                    }`}
                  >
                    <div className="space-y-0.5">
                      <Label className="text-base font-medium">{item.label}</Label>
                      <p className="text-sm text-muted-foreground">
                        {item.description}
                      </p>
                    </div>
                    <Switch
                      checked={notifications[item.key]}
                      onCheckedChange={(checked) =>
                        setNotifications({ ...notifications, [item.key]: checked })
                      }
                    />
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="general" className="space-y-6 mt-6">
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <SettingsIcon className="w-5 h-5" />
                  Appearance
                </CardTitle>
                <CardDescription>Customize the look and feel of your app</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between py-3 border-b border-border">
                  <div className="space-y-0.5">
                    <Label className="text-base font-medium">Theme</Label>
                    <p className="text-sm text-muted-foreground">
                      Choose your preferred color scheme
                    </p>
                  </div>
                  <ThemeSwitch />
                </div>

                {/* NEW: Chat Widget Toggle */}
                <div className="flex items-center justify-between py-3">
                  <div className="space-y-0.5">
                    <Label className="text-base font-medium">Global Chat Widget</Label>
                    <p className="text-sm text-muted-foreground">
                      Show floating AI chat in bottom right corner (desktop only)
                    </p>
                  </div>
                  <Switch
                    checked={typeof window !== 'undefined' ? (localStorage.getItem('noem-widget-enabled') === null || localStorage.getItem('noem-widget-enabled') === 'true') : true}
                    onCheckedChange={(checked) => {
                      if (typeof window !== 'undefined') {
                        localStorage.setItem('noem-widget-enabled', checked.toString());
                        toast({
                          title: checked ? "Chat Widget Enabled" : "Chat Widget Disabled",
                          description: checked 
                            ? "The AI chat widget will appear on desktop. Refresh to see changes." 
                            : "The AI chat widget is now hidden. Refresh to see changes."
                        });
                      }
                    }}
                  />
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Globe className="w-5 h-5" />
                  Language & Region
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2">
                  <Label>Language</Label>
                  <Select
                    value={lang}
                    onValueChange={(value) => {
                      setLang(value as "en" | "fr" | "es" | "ar");
                      toast({
                        title: "Language updated",
                        description:
                          value === "en" ? "English selected" :
                          value === "fr" ? "Français sélectionné" :
                          value === "es" ? "Español seleccionado" :
                          "تم اختيار العربية"
                      });
                    }}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select language" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="en">English (EN)</SelectItem>
                      <SelectItem value="fr">Français (FR)</SelectItem>
                      <SelectItem value="es">Español (ES)</SelectItem>
                      <SelectItem value="ar">العربية (AR)</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    Select your preferred language for the app interface. Arabic will switch the layout to right-to-left automatically.
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Badge variant="outline">English</Badge>
                    <Badge variant="outline">Français</Badge>
                    <Badge variant="outline">Español</Badge>
                    <Badge variant="outline">العربية</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-lg border-2 border-brand-primary/20">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Volume2 className="w-5 h-5 text-brand-primary" />
                  Text-to-Speech Settings
                </CardTitle>
                <CardDescription>Configure voice preferences for guided content</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Voice Provider Selection */}
                <div className="space-y-2">
                  <Label>Voice Provider</Label>
                  <Select
                    value={ttsPreferences.provider}
                    onValueChange={(value: TTSProvider) => {
                      const newPreferences = { ...ttsPreferences, provider: value };
                      if (value === "browser") {
                        newPreferences.voiceName = undefined;
                        newPreferences.meditationVoiceName = undefined;
                        newPreferences.affirmationVoiceName = undefined;
                      } else if (value === "elevenlabs") {
                        const defGeneral = ttsPreferences.voiceGender === "male" ? "ErXwobaYiN019PkySvjV" : "21m00Tcm4TlvDq8ikWAM";
                        const defMeditation = "EXAVITQu4vr4xnSDxMaL"; // Bella (softer)
                        const defAffirmation = ttsPreferences.voiceGender === "male" ? "yoZ06aMxZJJ28mfd3POQ" : "21m00Tcm4TlvDq8ikWAM";
                        newPreferences.voiceName = defGeneral;
                        newPreferences.meditationVoiceName = defMeditation;
                        newPreferences.affirmationVoiceName = defAffirmation;
                      } else {
                        const defGeneral = ttsPreferences.voiceGender === "male" ? "echo" : "nova";
                        const defMeditation = "shimmer";
                        const defAffirmation = ttsPreferences.voiceGender === "male" ? "fable" : "nova";
                        newPreferences.voiceName = defGeneral;
                        newPreferences.meditationVoiceName = defMeditation;
                        newPreferences.affirmationVoiceName = defAffirmation;
                      }
                      handleTTSPreferenceChange(newPreferences);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="browser">
                        Browser TTS (Free)
                      </SelectItem>
                      <SelectItem 
                        value="openai"
                        disabled={!canUseProvider("openai")}
                      >
                        {getProviderLabel("openai")}
                      </SelectItem>
                      <SelectItem 
                        value="openai-hd"
                        disabled={!canUseProvider("openai-hd")}
                      >
                        {getProviderLabel("openai-hd")}
                      </SelectItem>
                      <SelectItem 
                        value="elevenlabs"
                        disabled={!canUseProvider("elevenlabs")}
                      >
                        ElevenLabs (Premium)
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  {!canUseProvider(ttsPreferences.provider) && (
                    <Alert className="bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800">
                      <AlertDescription className="text-xs text-amber-800 dark:text-amber-300">
                        Upgrade to Premium or VIP to unlock advanced TTS voices
                      </AlertDescription>
                    </Alert>
                  )}
                </div>

                {/* Voice Gender Selection */}
                <div className="space-y-2">
                  <Label>Voice Gender</Label>
                  <Select
                    value={ttsPreferences.voiceGender}
                    onValueChange={(value: VoiceGender) => {
                      const newPreferences = { ...ttsPreferences, voiceGender: value };
                      if (ttsPreferences.provider === "elevenlabs") {
                        const defGeneral = value === "male" ? "ErXwobaYiN019PkySvjV" : "21m00Tcm4TlvDq8ikWAM";
                        const defMeditation = "EXAVITQu4vr4xnSDxMaL";
                        const defAffirmation = value === "male" ? "yoZ06aMxZJJ28mfd3POQ" : "21m00Tcm4TlvDq8ikWAM";
                        newPreferences.voiceName = newPreferences.voiceName || defGeneral;
                        newPreferences.meditationVoiceName = newPreferences.meditationVoiceName || defMeditation;
                        newPreferences.affirmationVoiceName = newPreferences.affirmationVoiceName || defAffirmation;
                      } else if (ttsPreferences.provider === "openai" || ttsPreferences.provider === "openai-hd") {
                        const defGeneral = value === "male" ? "echo" : "nova";
                        const defMeditation = "shimmer";
                        const defAffirmation = value === "male" ? "fable" : "nova";
                        newPreferences.voiceName = newPreferences.voiceName || defGeneral;
                        newPreferences.meditationVoiceName = newPreferences.meditationVoiceName || defMeditation;
                        newPreferences.affirmationVoiceName = newPreferences.affirmationVoiceName || defAffirmation;
                      }
                      handleTTSPreferenceChange(newPreferences);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="female">Female</SelectItem>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="neutral">Neutral</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* ElevenLabs Voice Selection */}
                {ttsPreferences.provider === "elevenlabs" && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Label>ElevenLabs Voices</Label>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-2">
                          <Switch
                            id="show_all_eleven"
                            checked={showAllEleven}
                            onCheckedChange={setShowAllEleven}
                          />
                          <Label htmlFor="show_all_eleven" className="text-xs text-muted-foreground">
                            Show all
                          </Label>
                        </div>
                        <Button variant="outline" size="sm" onClick={refreshElevenVoices} disabled={refreshingVoices}>
                          {refreshingVoices ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              Refreshing...
                            </>
                          ) : (
                            "Refresh"
                          )}
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>General Conversation</Label>
                      <Select
                        value={ttsPreferences.voiceName}
                        onValueChange={(value) => handleTTSPreferenceChange({ voiceName: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select a voice" />
                        </SelectTrigger>
                        <SelectContent className="max-h-[400px]">
                          {(showAllEleven
                            ? hybridTtsService.getElevenLabsVoices()
                            : hybridTtsService.getElevenLabsVoicesByGender(ttsPreferences.voiceGender)
                          ).map((voice) => (
                            <SelectItem key={voice.id} value={voice.id}>
                              <div className="flex flex-col py-1">
                                <span className="font-medium">{voice.name}</span>
                                <span className="text-xs text-muted-foreground">
                                  {voice.accent} • {voice.age} • {voice.useCase}
                                </span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Meditation</Label>
                      <Select
                        value={ttsPreferences.meditationVoiceName || ""}
                        onValueChange={(value) => handleTTSPreferenceChange({ meditationVoiceName: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select a voice for Meditation" />
                        </SelectTrigger>
                        <SelectContent className="max-h-[400px]">
                          {(showAllEleven
                            ? hybridTtsService.getElevenLabsVoices()
                            : hybridTtsService.getElevenLabsVoicesByGender(ttsPreferences.voiceGender)
                          ).map((voice) => (
                            <SelectItem key={voice.id} value={voice.id}>
                              <div className="flex flex-col py-1">
                                <span className="font-medium">{voice.name}</span>
                                <span className="text-xs text-muted-foreground">
                                  {voice.accent} • {voice.age} • {voice.useCase}
                                </span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Affirmations</Label>
                      <Select
                        value={ttsPreferences.affirmationVoiceName || ""}
                        onValueChange={(value) => handleTTSPreferenceChange({ affirmationVoiceName: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select a voice for Affirmations" />
                        </SelectTrigger>
                        <SelectContent className="max-h-[400px]">
                          {(showAllEleven
                            ? hybridTtsService.getElevenLabsVoices()
                            : hybridTtsService.getElevenLabsVoicesByGender(ttsPreferences.voiceGender)
                          ).map((voice) => (
                            <SelectItem key={voice.id} value={voice.id}>
                              <div className="flex flex-col py-1">
                                <span className="font-medium">{voice.name}</span>
                                <span className="text-xs text-muted-foreground">
                                  {voice.accent} • {voice.age} • {voice.useCase}
                                </span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <p className="text-xs text-muted-foreground">
                      {showAllEleven
                        ? `${hybridTtsService.getElevenLabsVoices().length} voices available`
                        : `${hybridTtsService.getElevenLabsVoicesByGender(ttsPreferences.voiceGender).length} voices available (includes voices without gender tag)`}
                    </p>
                  </div>
                )}

                {/* OpenAI Voice Selection */}
                {(ttsPreferences.provider === "openai" || ttsPreferences.provider === "openai-hd") && (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label>General Conversation</Label>
                      <Select
                        value={ttsPreferences.voiceName}
                        onValueChange={(value) => handleTTSPreferenceChange({ voiceName: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select a voice" />
                        </SelectTrigger>
                        <SelectContent>
                          {hybridTtsService.getVoicesByGender(ttsPreferences.voiceGender).map((voice) => (
                            <SelectItem key={voice.id} value={voice.id}>
                              <div className="flex flex-col">
                                <span className="font-medium">{voice.name}</span>
                                <span className="text-xs text-muted-foreground">{voice.description}</span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Meditation</Label>
                      <Select
                        value={ttsPreferences.meditationVoiceName || ""}
                        onValueChange={(value) => handleTTSPreferenceChange({ meditationVoiceName: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select a voice for Meditation" />
                        </SelectTrigger>
                        <SelectContent>
                          {hybridTtsService.getVoicesByGender(ttsPreferences.voiceGender).map((voice) => (
                            <SelectItem key={voice.id} value={voice.id}>
                              <div className="flex flex-col">
                                <span className="font-medium">{voice.name}</span>
                                <span className="text-xs text-muted-foreground">{voice.description}</span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Affirmations</Label>
                      <Select
                        value={ttsPreferences.affirmationVoiceName || ""}
                        onValueChange={(value) => handleTTSPreferenceChange({ affirmationVoiceName: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select a voice for Affirmations" />
                        </SelectTrigger>
                        <SelectContent>
                          {hybridTtsService.getVoicesByGender(ttsPreferences.voiceGender).map((voice) => (
                            <SelectItem key={voice.id} value={voice.id}>
                              <div className="flex flex-col">
                                <span className="font-medium">{voice.name}</span>
                                <span className="text-xs text-muted-foreground">{voice.description}</span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                )}

                {/* Voice Speed */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>Voice Speed</Label>
                    <span className="text-sm text-muted-foreground">{ttsPreferences.speed.toFixed(1)}x</span>
                  </div>
                  <Slider
                    value={[ttsPreferences.speed]}
                    onValueChange={([value]) => handleTTSPreferenceChange({ speed: value })}
                    min={0.5}
                    max={2.0}
                    step={0.1}
                    className="w-full"
                  />
                </div>

                {/* Test Voice Button */}
                <Button
                  onClick={testTTS}
                  disabled={isTesting || !canUseProvider(ttsPreferences.provider)}
                  className="w-full"
                  variant="outline"
                >
                  {isTesting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Playing...
                    </>
                  ) : (
                    <>
                      <Radio className="w-4 h-4 mr-2" />
                      Test Voice
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            <Card className="shadow-lg border-2 border-brand-primary/20">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-brand-primary" />
                  AI Integration
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <Label>OpenAI API Key (Optional)</Label>
                  <div className="flex gap-2">
                    <Input 
                      type="password" 
                      placeholder="sk-..." 
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      className="flex-1"
                    />
                    <Button className="bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white">
                      Save
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Enable AI-generated affirmations, meditation scripts, and journal insights. Get your API key from{" "}
                    <a 
                      href="https://platform.openai.com" 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="text-brand-primary hover:underline font-medium"
                    >
                      OpenAI Platform
                    </a>
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-lg bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20 border-2 border-green-200 dark:border-green-800">
              <CardContent className="p-6 space-y-3">
                <div className="flex items-start gap-3">
                  <Shield className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h4 className="font-semibold text-foreground">Your Data is Safe</h4>
                    <p className="text-xs text-muted-foreground">
                      All your personal data is stored securely. We use industry-standard encryption and never share your information.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="plans" className="space-y-6 mt-6">
            <Card className="shadow-lg border-2 border-brand-primary/30">
              <CardHeader>
                <div className="space-y-2">
                  <CardTitle>Current Plan</CardTitle>
                  {isAuthLoading || !profile ? (
                    <Badge variant="outline" className="gap-1">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      <span className="text-xs">Loading...</span>
                    </Badge>
                  ) : isAdmin ? (
                    <Badge className="bg-gradient-to-r from-purple-600 to-pink-600 text-white gap-1">
                      <Shield className="w-3 h-3" />
                      <span>Admin (Full Access & Lifetime)</span>
                    </Badge>
                  ) : (
                    <Badge className="bg-gradient-to-r from-brand-primary to-brand-secondary text-white gap-1">
                      {profile.plan !== "free" && <Crown className="w-3 h-3" />}
                      <span className="capitalize">{profile.plan}</span>
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {isAuthLoading || !profile ? (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Loading your plan information...
                  </div>
                ) : isAdmin ? (
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">
                      You have administrator access with unlimited features and lifetime plan access.
                    </p>
                    <div className="p-3 rounded-lg bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-950/20 dark:to-pink-950/20 border border-purple-200 dark:border-purple-800">
                      <p className="text-sm text-foreground font-medium flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-purple-600" />
                        All premium features, AI capabilities, and admin tools are available to you.
                      </p>
                    </div>
                  </div>
                ) : (
                  profile.plan === "free" ? (
                    <>
                      <p className="text-sm text-muted-foreground">
                        You're currently using the free plan with essential mindset tools.
                      </p>
                      <div className="p-3 rounded-lg bg-brand-primary/10 border border-brand-primary/20">
                        <p className="text-sm text-foreground font-medium">
                          Upgrade to unlock advanced features like AI insights, vision boards, and habit tracking.
                        </p>
                      </div>
                    </>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      You have access to all {profile.plan} features. Thank you for supporting Thrive Wealthy Life!
                    </p>
                  )
                )}
              </CardContent>
            </Card>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold text-foreground">Subscription Plans</h3>
                <Badge variant="outline" className="gap-2">
                  <Zap className="w-3 h-3" />
                  Compare Plans
                </Badge>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                {plans.map((plan) => {
                  // Determine if this plan is the user's current plan
                  const isCurrentPlan = profile && !isAuthLoading && (
                    (plan.id === "free" && profile.plan === "free") ||
                    (plan.id === "premium" && profile.plan === "premium" && profile.billing_interval === "month") ||
                    (plan.id === "yearly" && profile.plan === "premium" && profile.billing_interval === "year")
                  );

                  return (
                    <Card 
                      key={plan.id}
                      className={`shadow-lg hover:shadow-xl transition-all ${
                        isCurrentPlan ? "ring-2 ring-brand-primary" : ""
                      }`}
                    >
                      <CardContent className="p-6 space-y-4">
                        {plan.badge && (
                          <Badge className={`${plan.badgeColor} text-white`}>
                            {plan.badge}
                          </Badge>
                        )}
                        <div className="space-y-2">
                          <h4 className="text-xl font-bold text-foreground">{plan.name}</h4>
                          <div>
                            <div className="flex items-baseline gap-1">
                              <span className="text-3xl font-bold text-foreground">
                                {plan.id === "free" && "$0"}
                                {plan.id === "premium" && (
                                  premiumAmount !== null
                                    ? <Price amountUSD={premiumAmount} />
                                    : <span className="text-sm text-muted-foreground">Configure in Admin</span>
                                )}
                                {plan.id === "yearly" && (
                                  yearlyAmount !== null
                                    ? <Price amountUSD={yearlyAmount} />
                                    : <span className="text-sm text-muted-foreground">Configure in Admin</span>
                                )}
                              </span>
                              <span className="text-sm text-muted-foreground">/ {plan.period}</span>
                            </div>
                          </div>
                          <p className="text-sm text-muted-foreground">{plan.description}</p>
                        </div>

                        <ul className="space-y-2">
                          {plan.features.map((feature, index) => (
                            <li key={index} className="flex items-start gap-2 text-sm">
                              <Check className="w-4 h-4 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                              <span className="text-foreground">{feature}</span>
                            </li>
                          ))}
                        </ul>

                        <Button 
                          className={`w-full ${
                            plan.disabled || !profile || isCurrentPlan
                              ? "bg-muted text-muted-foreground cursor-not-allowed" 
                              : `bg-gradient-to-r ${plan.color} hover:opacity-90 text-white shadow-lg`
                          }`}
                          disabled={!profile || isCurrentPlan || plan.disabled}
                          onClick={() => {
                            if (!profile || isCurrentPlan || plan.disabled) return;
                            if (plan.id === "premium") {
                              router.push("/pricing?plan=premium");
                            } else if (plan.id === "yearly") {
                              router.push("/pricing?plan=yearly");
                            } else {
                              router.push("/pricing");
                            }
                          }}
                        >
                          {!profile
                            ? "Loading..."
                            : isCurrentPlan
                            ? "Current Plan"
                            : plan.buttonText}
                        </Button>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="backup" className="space-y-6 mt-6">
            <BackupRecoveryPanel />
          </TabsContent>
        </Tabs>
      </div>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="w-5 h-5" />
              Delete Account Permanently?
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-2">
              <p>
                This action cannot be undone. This will permanently delete your account and remove all your data from our servers.
              </p>
              <p className="font-semibold text-foreground">
                You will lose:
              </p>
              <ul className="list-disc list-inside space-y-1 text-sm">
                <li>All your affirmations and meditations</li>
                <li>Gratitude and journal entries</li>
                <li>Progress tracking and streaks</li>
                <li>Vision boards and habit data</li>
                <li>Your subscription and billing information</li>
              </ul>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteAccount}
              disabled={isDeleting}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Yes, Delete My Account
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppLayout>
  );
}
