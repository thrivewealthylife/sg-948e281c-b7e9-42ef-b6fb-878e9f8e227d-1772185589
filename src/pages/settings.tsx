import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { profileService } from "@/services/profileService";
import { pricingService } from "@/services/pricingService";
import { toast } from "@/hooks/use-toast";
import { AppLayout } from "@/components/AppLayout";
import { getInitials } from "@/lib/utils";
import { AvatarCropModal } from "@/components/AvatarCropModal";
import type { Area as CroppedArea } from "react-easy-crop";
import { Check } from "lucide-react";
import { Price } from "@/components/Price";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BackupRecoveryPanel } from "@/components/BackupRecoveryPanel";
import { ConciergePanel } from "@/components/ConciergePanel";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { billingService } from "@/services/billingService";
import { supabase } from "@/integrations/supabase/client";
import { ThemeSwitch } from "@/components/ThemeSwitch";
import { useI18n } from "@/contexts/I18nContext";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Volume2, Globe, Moon, Loader2 } from "lucide-react";

type TTSProvider = "browser" | "openai" | "elevenlabs";
type Voice = { id: string; name: string };

export default function SettingsPage() {
  const { user, profile, loading: isAuthLoading, refreshProfile } = useUniversalAuth();
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingPortal, setLoadingPortal] = useState(false);
  const [showCropModal, setShowCropModal] = useState(false);
  const [imageToCrop, setImageToCrop] = useState<string | null>(null);

  // Dynamic plan pricing
  const [premiumAmount, setPremiumAmount] = useState<number | null>(null);
  const [yearlyAmount, setYearlyAmount] = useState<number | null>(null);

  // Language state with confirmation dialog
  const { language, setLanguage, t } = useI18n();
  const [showLanguageConfirm, setShowLanguageConfirm] = useState(false);
  const [pendingLanguage, setPendingLanguage] = useState<"en" | "fr" | null>(null);
  
  // TTS state - Add loading flag to prevent premature saving
  const [ttsLoading, setTtsLoading] = useState(true);
  const [ttsEnabled, setTtsEnabled] = useState(false);
  const [ttsProvider, setTtsProvider] = useState<TTSProvider>("browser");
  const [availableVoices, setAvailableVoices] = useState<Voice[]>([]);
  const [loadingVoices, setLoadingVoices] = useState(false);
  const [ttsVoice, setTtsVoice] = useState("");
  const [ttsRate, setTtsRate] = useState(1);
  const [ttsPitch, setTtsPitch] = useState(1);
  const [savingTTS, setSavingTTS] = useState(false);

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

  // Load TTS preferences - FIXED to properly handle persistence
  useEffect(() => {
    if (profile) {
      const loadTTSPrefs = async () => {
        setTtsLoading(true);
        try {
          const prefs = await profileService.getPreferences(profile.id);
          
          console.log("[Settings] 📥 Loading TTS preferences:", prefs.tts);
          
          if (prefs.tts) {
            setTtsEnabled(prefs.tts.enabled ?? false);
            setTtsProvider((prefs.tts.provider as TTSProvider) ?? "browser");
            setTtsVoice(prefs.tts.voiceName ?? "");
            setTtsRate(prefs.tts.rate ?? 1);
            setTtsPitch(prefs.tts.pitch ?? 1);
            
            console.log("[Settings] ✅ TTS preferences loaded:", {
              enabled: prefs.tts.enabled,
              provider: prefs.tts.provider,
              voice: prefs.tts.voiceName,
              rate: prefs.tts.rate,
              pitch: prefs.tts.pitch
            });
          } else {
            console.log("[Settings] ℹ️ No TTS preferences found, using defaults");
          }
        } catch (error) {
          console.error("[Settings] ❌ Failed to load TTS preferences:", error);
          toast({
            title: "Error Loading TTS Settings",
            description: "Could not load your saved TTS preferences. Using defaults.",
            variant: "destructive"
          });
        } finally {
          // Remove setTimeout - set loading to false immediately
          setTtsLoading(false);
        }
      };
      loadTTSPrefs();
    }
  }, [profile]);

  // Fetch voices when provider or enabled status changes - ONLY AFTER TTS PREFERENCES ARE LOADED
  useEffect(() => {
    // Don't fetch voices if TTS preferences are still loading
    if (ttsLoading) {
      return;
    }

    const fetchVoices = async () => {
      if (!ttsEnabled) {
        setAvailableVoices([]);
        return;
      }

      setLoadingVoices(true);
      try {
        let voices: Voice[] = [];
        if (ttsProvider === "browser") {
          const getBrowserVoices = () => {
            const browserVoices = window.speechSynthesis.getVoices();
            return browserVoices.map(v => ({ id: v.name, name: `${v.name} (${v.lang})` }));
          };
          
          voices = getBrowserVoices();
          if (voices.length === 0) {
            window.speechSynthesis.onvoiceschanged = () => {
              const updatedVoices = getBrowserVoices();
              setAvailableVoices(updatedVoices);
              
              // If we have a saved voice preference, try to restore it
              if (ttsVoice && !updatedVoices.find(v => v.id === ttsVoice)) {
                console.log("[Settings] ⚠️ Saved voice not found, keeping preference:", ttsVoice);
              }
            };
          }
        } else if (ttsProvider === "openai") {
          voices = [
            { id: "alloy", name: "Alloy (Neutral)" },
            { id: "echo", name: "Echo (Male)" },
            { id: "fable", name: "Fable (Storyteller)" },
            { id: "onyx", name: "Onyx (Deep Male)" },
            { id: "nova", name: "Nova (Female)" },
            { id: "shimmer", name: "Shimmer (Expressive Female)" },
          ];
        } else if (ttsProvider === "elevenlabs") {
          // Get the user's session token for authentication
          const { data: { session } } = await supabase.auth.getSession();
          
          if (!session?.access_token) {
            throw new Error("No authentication token available");
          }

          const response = await fetch("/api/elevenlabs/voices", {
            headers: {
              "Authorization": `Bearer ${session.access_token}`
            }
          });
          
          if (response.ok) {
            const data = await response.json();
            voices = data.voices.map((v: any) => ({ id: v.voice_id || v.id, name: v.name }));
          } else {
            throw new Error("Failed to fetch ElevenLabs voices.");
          }
        }
        
        setAvailableVoices(voices);
        
        console.log("[Settings] 🎙️ Voices loaded for provider:", ttsProvider, voices.length);

        // FIXED: Don't reset voice if it's already set and valid for this provider
        // Only set to first voice if current voice is empty or not in the list
        if (voices.length > 0) {
          if (!ttsVoice || !voices.find(v => v.id === ttsVoice)) {
            console.log("[Settings] 🔄 Voice not found in list, setting to first available");
            setTtsVoice(voices[0].id);
          } else {
            console.log("[Settings] ✅ Keeping existing voice:", ttsVoice);
          }
        } else if (!ttsVoice) {
          setTtsVoice("");
        }

      } catch (error) {
        console.error("[Settings] ❌ Failed to fetch voices:", error);
        setAvailableVoices([]);
        toast({ title: "Error", description: "Could not load voices for the selected provider.", variant: "destructive" });
      } finally {
        setLoadingVoices(false);
      }
    };

    fetchVoices();
  }, [ttsProvider, ttsEnabled, ttsLoading]);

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
        "Everything in Monthly Plan",
        "Save 2 months with annual billing",
        "Exclusive early access to new features"
      ],
      color: "from-green-600 to-emerald-600",
      buttonText: "Upgrade to Yearly",
      disabled: false
    }
  ];

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || "");
      setAvatarUrl(profile.avatar_url || null);
    }
  }, [profile]);

  // 🔍 Debug logging for subscription status
  useEffect(() => {
    if (profile) {
      console.log("[Settings] Current profile data:", {
        plan: profile.plan,
        billing_interval: profile.billing_interval,
        subscription_status: profile.subscription_status,
        subscription_type: profile.subscription_type,
        updated_at: profile.updated_at
      });
    }
  }, [profile]);

  const handleProfileUpdate = async () => {
    if (!user) {
      console.error("[Settings] ❌ No user found");
      toast({ 
        title: "Error", 
        description: "User not found. Please try logging in again.", 
        variant: "destructive" 
      });
      return;
    }

    if (!fullName.trim()) {
      console.error("[Settings] ❌ Empty full name");
      toast({ 
        title: "Validation Error", 
        description: "Full name cannot be empty.", 
        variant: "destructive" 
      });
      return;
    }

    try {
      setLoading(true);
      
      console.log("[Settings] 🔄 Updating profile:", {
        userId: user.id,
        fullName: fullName.trim(),
        currentProfile: {
          id: profile?.id,
          email: profile?.email,
          currentName: profile?.full_name
        }
      });

      const updatedProfile = await profileService.updateProfile(user.id, {
        full_name: fullName.trim(),
      });

      if (!updatedProfile) {
        console.error("[Settings] ❌ Profile update returned null");
        throw new Error("Profile update returned null - check console for details");
      }

      console.log("[Settings] ✅ Profile updated successfully:", {
        fullName: updatedProfile.full_name,
        id: updatedProfile.id
      });

      toast({ 
        title: "Success", 
        description: "Profile updated successfully." 
      });

      // Refresh the profile to show updated data
      console.log("[Settings] 🔄 Refreshing profile context...");
      await refreshProfile();
      console.log("[Settings] ✅ Profile refreshed");
    } catch (error: any) {
      console.error("[Settings] ❌ Profile update failed:", {
        error,
        message: error?.message,
        stack: error?.stack
      });
      toast({ 
        title: "Error", 
        description: error?.message || "Failed to update profile. Please try again.", 
        variant: "destructive" 
      });
    } finally {
      setLoading(false);
    }
  };

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.addEventListener("load", () => {
        setImageToCrop(reader.result as string);
        setShowCropModal(true);
      });
      reader.readAsDataURL(file);
    }
  };

  const handleCropComplete = async (croppedImage: Blob) => {
    if (!user) return;

    setLoading(true);
    setShowCropModal(false);

    try {
      const croppedImageFile = new File([croppedImage], "avatar.jpg", { type: "image/jpeg" });
      
      const { url, error } = await profileService.uploadAvatar(user.id, croppedImageFile);

      if (error) {
        throw new Error(error);
      }

      setAvatarUrl(url);
      refreshProfile();
      toast({ title: "Success", description: "Avatar updated successfully." });

    } catch (error: any) {
      toast({ title: "Error", description: `Failed to upload avatar: ${error.message}`, variant: "destructive" });
    } finally {
      setLoading(false);
      setImageToCrop(null);
    }
  };

  const handleDeleteAccount = async () => {
    if (!user) return;
    const { error } = await profileService.deleteAccount(user.id);
    if (error) {
      toast({ title: "Error", description: "Failed to delete account.", variant: "destructive" });
    } else {
      toast({ title: "Success", description: "Account deleted successfully." });
      router.push("/");
    }
  };

  const handleManageSubscription = async () => {
    try {
      setLoadingPortal(true);
      const result = await billingService.openCustomerPortal();
      if (result.ok) {
        window.location.href = result.url;
      } else {
        toast({
          title: "Error",
          description: result.error || "Could not open billing portal.",
          variant: "destructive",
        });
      }
    } catch (e: any) {
      toast({
        title: "Unexpected Error",
        description: e.message,
        variant: "destructive",
      });
    } finally {
      setLoadingPortal(false);
    }
  };

  const handleForceRefresh = async () => {
    console.log("[Settings] 🔄 Force refreshing profile...");
    
    // First, invalidate the cache
    const { profileService } = await import("@/services/profileService");
    profileService.forceInvalidateCache();
    
    // Then refresh the profile
    await refreshProfile();
    
    toast({
      title: "Profile Refreshed",
      description: "Your profile data has been reloaded from the database.",
    });
  };

  // Save TTS Settings with Verification
  const handleSaveTTSSettings = async () => {
    if (!user || !profile) {
      toast({ title: "Error", description: "User session not found.", variant: "destructive" });
      return;
    }
    
    setSavingTTS(true);
    
    try {
      const ttsPreferences = {
        enabled: ttsEnabled,
        provider: ttsProvider,
        voiceName: ttsVoice,
        rate: ttsRate,
        pitch: ttsPitch
      };
      
      console.log("[Settings] 💾 Saving TTS settings...", ttsPreferences);
      
      // 1. Save to database
      await profileService.updatePreferences(profile.id, {
        tts: ttsPreferences
      });

      // 2. Verify by reading back from database immediately
      console.log("[Settings] 🔍 Verifying saved settings...");
      const savedPrefs = await profileService.getPreferences(profile.id);
      
      const savedEnabled = savedPrefs.tts?.enabled ?? false;
      
      if (savedEnabled !== ttsEnabled) {
        console.warn("[Settings] ⚠️ Verification failed! Saved:", ttsEnabled, "Got:", savedEnabled, {
          rawPrefs: savedPrefs
        });
        
        toast({
          title: "Settings Saved (Verification Mismatch)",
          description: "We saved your TTS settings, but the database returned a different value. This may be due to profile sync. Try refreshing the page.",
          variant: "destructive"
        });
      } else {
        console.log("[Settings] ✅ Verification passed!", {
          enabled: savedEnabled,
          rawPrefs: savedPrefs
        });
        
        toast({
          title: "Settings Saved & Verified",
          description: "Your text-to-speech preferences have been successfully saved to the database.",
        });
      }
    } catch (error: any) {
      console.error("[Settings] ❌ Save failed:", error);
      toast({
        title: "Save Failed",
        description: error.message || "Could not save settings. Please try again.",
        variant: "destructive"
      });
    } finally {
      setSavingTTS(false);
    }
  };

  // Handle language change with confirmation
  const handleLanguageSelect = (newLang: "en" | "fr") => {
    if (newLang === language) return; // No change needed
    setPendingLanguage(newLang);
    setShowLanguageConfirm(true);
  };

  const confirmLanguageChange = () => {
    if (pendingLanguage) {
      setLanguage(pendingLanguage);
      setShowLanguageConfirm(false);
      setPendingLanguage(null);
      toast({
        title: t("common.success"),
        description: t("settings.language.changed"),
      });
    }
  };

  const cancelLanguageChange = () => {
    setShowLanguageConfirm(false);
    setPendingLanguage(null);
  };

  if (isAuthLoading) {
    return <AppLayout><div className="flex justify-center items-center h-screen">Loading...</div></AppLayout>;
  }

  if (!user) {
    router.push("/login");
    return null;
  }

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold text-foreground">Settings</h1>
          <Button variant="outline" size="sm" onClick={handleForceRefresh}>
            🔄 Refresh Profile
          </Button>
        </div>
        <Tabs defaultValue="general">
          <TabsList className="flex w-full overflow-x-auto">
            <TabsTrigger value="general">General</TabsTrigger>
            <TabsTrigger value="profile">Profile</TabsTrigger>
            <TabsTrigger value="subscription">Subscription</TabsTrigger>
            <TabsTrigger value="data">Data & Privacy</TabsTrigger>
            <TabsTrigger value="concierge">Concierge</TabsTrigger>
            <TabsTrigger value="security">Security</TabsTrigger>
          </TabsList>
          
          {/* NEW: General Settings Tab */}
          <TabsContent value="general" className="mt-6 space-y-6">
            {/* Language Selection */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Globe className="w-5 h-5" />
                  {t("settings.language.title")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="language">{t("settings.language.selectLanguage")}</Label>
                  <Select value={language} onValueChange={handleLanguageSelect}>
                    <SelectTrigger id="language" className="w-full md:w-[300px]">
                      <SelectValue placeholder={t("settings.language.selectLanguage")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="en">🇺🇸 English</SelectItem>
                      <SelectItem value="fr">🇫🇷 Français</SelectItem>
                      {/* Temporarily hidden until translations are complete:
                      <SelectItem value="es">🇪🇸 Español</SelectItem>
                      <SelectItem value="ar">🇸🇦 العربية</SelectItem>
                      */}
                    </SelectContent>
                  </Select>
                  <p className="text-sm text-muted-foreground">
                    {t("settings.language.description")}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Theme Selection */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Moon className="w-5 h-5" />
                  Appearance
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <Label>Theme</Label>
                    <p className="text-sm text-muted-foreground">
                      Choose between light and dark mode
                    </p>
                  </div>
                  <ThemeSwitch />
                </div>
              </CardContent>
            </Card>

            {/* TTS Settings */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Volume2 className="w-5 h-5" />
                  Text-to-Speech (TTS)
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Enable/Disable TTS */}
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <Label htmlFor="tts-enabled">Enable TTS</Label>
                    <p className="text-sm text-muted-foreground">
                      Allow audio playback of text content
                    </p>
                  </div>
                  <Switch
                    id="tts-enabled"
                    checked={ttsEnabled}
                    onCheckedChange={setTtsEnabled}
                  />
                </div>
                
                {/* TTS Provider Selection */}
                <div className="space-y-2">
                  <Label htmlFor="tts-provider">Provider</Label>
                  <Select 
                    value={ttsProvider} 
                    onValueChange={(value) => {
                      const provider = value as TTSProvider;
                      console.log("[Settings] User selected TTS provider:", provider);
                      setTtsProvider(provider);
                    }} 
                    disabled={!ttsEnabled}
                  >
                    <SelectTrigger id="tts-provider" className="w-full md:w-[300px]">
                      <SelectValue placeholder="Select provider" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="browser">Browser (Default)</SelectItem>
                      <SelectItem value="openai">OpenAI</SelectItem>
                      <SelectItem value="elevenlabs">ElevenLabs</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-sm text-muted-foreground">
                    Select the text-to-speech service provider.
                  </p>
                </div>


                {/* TTS Voice Selection */}
                <div className="space-y-2">
                  <Label htmlFor="tts-voice">Voice</Label>
                  <div className="flex items-center gap-2">
                    <Select value={ttsVoice} onValueChange={setTtsVoice} disabled={!ttsEnabled || loadingVoices || availableVoices.length === 0}>
                      <SelectTrigger id="tts-voice" className="w-full md:w-[300px]">
                        <SelectValue placeholder="Select voice" />
                      </SelectTrigger>
                      <SelectContent>
                        {availableVoices.map(voice => (
                          <SelectItem key={voice.id} value={voice.id}>{voice.name}</SelectItem>
                        ))}
                         {availableVoices.length === 0 && !loadingVoices && (
                            <div className="px-2 py-1.5 text-sm text-muted-foreground">No voices available</div>
                         )}
                      </SelectContent>
                    </Select>
                    {loadingVoices && <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Choose your preferred voice for audio content.
                  </p>
                </div>

                {/* TTS Speed */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="tts-rate">Speech Rate</Label>
                    <span className="text-sm text-muted-foreground">{ttsRate.toFixed(1)}x</span>
                  </div>
                  <Slider
                    id="tts-rate"
                    min={0.5}
                    max={2}
                    step={0.1}
                    value={[ttsRate]}
                    onValueChange={([value]) => setTtsRate(value)}
                    disabled={!ttsEnabled}
                    className="w-full"
                  />
                  <p className="text-sm text-muted-foreground">
                    Adjust how fast the voice speaks (0.5x - 2.0x)
                  </p>
                </div>

                {/* TTS Pitch */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="tts-pitch">Voice Pitch</Label>
                    <span className="text-sm text-muted-foreground">{ttsPitch.toFixed(1)}</span>
                  </div>
                  <Slider
                    id="tts-pitch"
                    min={0.5}
                    max={2}
                    step={0.1}
                    value={[ttsPitch]}
                    onValueChange={([value]) => setTtsPitch(value)}
                    disabled={!ttsEnabled}
                    className="w-full"
                  />
                  <p className="text-sm text-muted-foreground">
                    Adjust the voice pitch (0.5 - 2.0)
                  </p>
                </div>

                {/* Save Button */}
                <Button 
                  onClick={handleSaveTTSSettings} 
                  disabled={savingTTS}
                  className="w-full md:w-auto"
                >
                  {savingTTS ? "Saving..." : "Save TTS Settings"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="profile" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Your Profile</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center space-x-4">
                  <div className="relative">
                    <Avatar className="h-20 w-20">
                      <AvatarImage key={avatarUrl} src={avatarUrl || undefined} alt={fullName} />
                      <AvatarFallback>{getInitials(fullName)}</AvatarFallback>
                    </Avatar>
                    <label htmlFor="avatar-upload" className="absolute bottom-0 right-0 bg-primary text-primary-foreground rounded-full p-1 cursor-pointer hover:bg-primary/90">
                      <Check className="h-4 w-4" />
                      <input id="avatar-upload" type="file" accept="image/*" className="hidden" onChange={onFileChange} />
                    </label>
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold">{fullName}</h2>
                    <p className="text-muted-foreground">{user.email}</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <label htmlFor="fullName" className="block text-sm font-medium text-foreground">
                    Full Name
                  </label>
                  <Input
                    id="fullName"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="max-w-md"
                  />
                </div>
                <Button onClick={handleProfileUpdate} disabled={loading}>
                  {loading ? "Saving..." : "Save Changes"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="subscription" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Manage Subscription</CardTitle>
              </CardHeader>
              <CardContent>
                {/* 🔍 Enhanced debug info with visual status indicators */}
                {profile && (
                  <div className="mb-6 p-4 bg-muted rounded-lg space-y-2">
                    <h3 className="font-semibold text-lg mb-2">Current Subscription Status</h3>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div>
                        <span className="text-muted-foreground">Plan:</span>
                        <span className="ml-2 font-medium">{profile.plan || "free"}</span>
                        {profile.plan === "premium" && (
                          <Badge className="ml-2 bg-green-600 text-white">Active</Badge>
                        )}
                      </div>
                      <div>
                        <span className="text-muted-foreground">Billing:</span>
                        <span className="ml-2 font-medium">{profile.billing_interval || "N/A"}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Status:</span>
                        <span className="ml-2 font-medium">{profile.subscription_status || "N/A"}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Type:</span>
                        <span className="ml-2 font-medium">{profile.subscription_type || "N/A"}</span>
                      </div>
                    </div>
                    <div className="pt-2 border-t">
                      <span className="text-xs text-muted-foreground">
                        Last updated: {profile.updated_at ? new Date(profile.updated_at).toLocaleString() : "N/A"}
                      </span>
                    </div>
                    {profile.plan === "free" && (
                      <div className="mt-3 p-3 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded">
                        <p className="text-sm text-amber-800 dark:text-amber-200">
                          ⚠️ If you just upgraded, click the "🔄 Refresh Profile" button at the top of this page to see your updated subscription.
                        </p>
                      </div>
                    )}
                  </div>
                )}
                
                {profile && profile.plan !== 'free' && (
                  <div className="mb-6">
                    <p className="mb-4">You are currently on the <span className="font-bold">{profile.billing_interval === 'year' ? 'Yearly' : 'Monthly'} Plan</span>.</p>
                    <Button onClick={handleManageSubscription} disabled={loadingPortal}>
                      {loadingPortal ? 'Loading...' : 'Manage in Stripe Portal'}
                    </Button>
                  </div>
                )}
                 <div className="grid md:grid-cols-3 gap-6">
                  {plans.map((plan) => {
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
                                      : <span className="text-sm text-muted-foreground">...</span>
                                  )}
                                  {plan.id === "yearly" && (
                                    yearlyAmount !== null
                                      ? <Price amountUSD={yearlyAmount} />
                                      : <span className="text-sm text-muted-foreground">...</span>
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
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="data" className="mt-6">
            <BackupRecoveryPanel />
          </TabsContent>

          <TabsContent value="concierge" className="mt-6">
            <ConciergePanel
              firstName={profile?.full_name?.split(" ")[0] || ""}
              meditation={{
                id: "default-meditation",
                title: "Default Meditation",
                description: "A calming session.",
                duration: "10",
                audio_url: "",
                category: "Mindfulness",
                image_url: null,
                created_at: new Date().toISOString(),
              }}
              onStartGuided={() => {
                toast({ title: "Info", description: "This is a placeholder action." });
              }}
              onPlayRecorded={() => {
                toast({ title: "Info", description: "This is a placeholder action." });
              }}
            />
          </TabsContent>

          <TabsContent value="security" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Account Security</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <h3 className="text-lg font-medium text-destructive">Danger Zone</h3>
                <div className="p-4 border border-destructive/50 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-semibold">Delete Account</h4>
                      <p className="text-sm text-muted-foreground">
                        Permanently delete your account and all associated data. This action is irreversible.
                      </p>
                    </div>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="destructive">Delete Account</Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete your
                            account and remove your data from our servers.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={handleDeleteAccount} className="bg-destructive hover:bg-destructive/90">
                            Yes, delete my account
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

        </Tabs>
      </div>
      
      {/* Language Change Confirmation Dialog */}
      <AlertDialog open={showLanguageConfirm} onOpenChange={setShowLanguageConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Globe className="w-5 h-5" />
              {t("settings.language.title")}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-base pt-2">
              {t("settings.language.confirmChange")} <span className="font-semibold">{pendingLanguage ? t(`settings.languageNames.${pendingLanguage}`) : ""}</span>?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={cancelLanguageChange}>
              {t("settings.language.cancel")}
            </AlertDialogCancel>
            <AlertDialogAction onClick={confirmLanguageChange} className="bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90">
              {t("settings.language.confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {showCropModal && imageToCrop && (
        <AvatarCropModal
          open={showCropModal}
          imageSrc={imageToCrop}
          onCropComplete={handleCropComplete}
          onClose={() => setShowCropModal(false)}
        />
      )}
    </AppLayout>
  );
}