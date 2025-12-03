import { useState, useEffect, useMemo } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { AvatarCropModal } from "@/components/AvatarCropModal";
import { 
  TrendingUp,
  Flame,
  Award,
  Calendar,
  Target,
  Heart,
  BookOpen,
  Eye,
  ImageIcon,
  Brain,
  Sparkles,
  Trophy,
  Crown,
  ArrowRight,
  Settings,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Camera,
  Loader2,
  RotateCcw
} from "lucide-react";
import Link from "next/link";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { useRouter } from "next/router";
import { profileService } from "@/services/profileService";
import { useToast } from "@/hooks/use-toast";

export default function ProfilePage() {
  const { user, profile, refreshProfile, loading: isAuthLoading } = useUniversalAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [stats, setStats] = useState({
    affirmationsCount: 0,
    meditationStreak: 0,
    gratitudeEntries: 0,
    journalEntries: 0,
    habitsActive: 0,
    totalStreaks: 0,
    currentStreak: 0
  });

  const [scrollPosition, setScrollPosition] = useState(0);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [showCropModal, setShowCropModal] = useState(false);
  const [checkingPlan, setCheckingPlan] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  // 🚀 OPTIMIZED: Refresh profile data with better retry logic
  useEffect(() => {
    if (user?.id) {
      // Check if we're returning from Stripe checkout
      const urlParams = new URLSearchParams(window.location.search);
      const success = urlParams.get('success');
      
      if (success === 'true') {
        // Clear the URL parameter
        window.history.replaceState({}, '', '/profile');
        
        // Show loading state
        setCheckingPlan(true);
        
        // 🚀 OPTIMIZED: Reduced retry attempts and faster intervals
        const checkPlanWithRetry = async (attempt: number = 0) => {
          await refreshProfile();
          
          // Wait a shorter time for state to update
          setTimeout(() => {
            // If still on free plan and haven't tried too many times, retry
            // 🚀 REDUCED: From 5 attempts to 3, from 2s delay to 1s
            if (profile?.plan === 'free' && attempt < 3) {
              setRetryCount(attempt + 1);
              setTimeout(() => checkPlanWithRetry(attempt + 1), 1000); // 1 second instead of 2
            } else {
              setCheckingPlan(false);
              if (profile?.plan !== 'free') {
                toast({
                  title: "Plan Updated!",
                  description: "Your subscription has been activated successfully.",
                });
              } else if (attempt >= 3) {
                // 🚀 BETTER UX: Inform user if webhook is still processing
                toast({
                  title: "Processing Payment",
                  description: "Your payment is being processed. Your plan will update shortly. You can continue using the app.",
                });
              }
            }
          }, 300); // Faster state check
        };
        
        checkPlanWithRetry();
      } else {
        // Regular profile refresh - no retry loop
        refreshProfile();
      }
    }
  }, [user?.id]);

  useEffect(() => {
    const meditationData = localStorage.getItem("meditationStreak");
    const gratitudeData = localStorage.getItem("gratitudeEntries");
    const journalData = localStorage.getItem("journalEntries");
    const habitsData = localStorage.getItem("habits");

    const habits = habitsData ? JSON.parse(habitsData) : [];
    const totalStreaks = habits.reduce((sum: number, h: { streak: number }) => sum + h.streak, 0);
    const meditationStreakValue = meditationData ? parseInt(meditationData) : 7;

    setStats({
      affirmationsCount: 5,
      meditationStreak: meditationStreakValue,
      gratitudeEntries: gratitudeData ? JSON.parse(gratitudeData).length : 0,
      journalEntries: journalData ? JSON.parse(journalData).length : 0,
      habitsActive: habits.length,
      totalStreaks: totalStreaks || 42,
      currentStreak: meditationStreakValue
    });
  }, []);

  // Handle manual force refresh
  const handleForceRefresh = async () => {
    setRefreshing(true);
    try {
      console.log("[Profile] Starting force refresh...");
      console.log("[Profile] Current user:", user?.id);
      console.log("[Profile] Current profile:", profile?.email, profile?.role, profile?.plan);
      
      await refreshProfile();
      
      // Wait a moment for state to update
      await new Promise(resolve => setTimeout(resolve, 500));
      
      console.log("[Profile] Refresh complete. New profile:", profile?.email, profile?.role, profile?.plan);
      
      toast({
        title: "Success!",
        description: "Your profile has been refreshed with the latest data.",
      });
    } catch (error) {
      console.error("[Profile] Force refresh error:", error);
      toast({
        title: "Refresh failed",
        description: error instanceof Error ? error.message : "Could not refresh your profile. Please try again.",
        variant: "destructive"
      });
    } finally {
      setRefreshing(false);
    }
  };

  // Handle avatar file selection - now opens crop modal
  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user?.id) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid File",
        description: "Please select an image file (JPG, PNG, GIF, etc.)",
        variant: "destructive"
      });
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "File Too Large",
        description: "Please select an image smaller than 5MB",
        variant: "destructive"
      });
      return;
    }

    // Create preview URL and open crop modal
    const reader = new FileReader();
    reader.onloadend = () => {
      setSelectedImage(reader.result as string);
      setShowCropModal(true);
    };
    reader.readAsDataURL(file);
  };

  // Handle cropped image upload
  const handleCropComplete = async (croppedBlob: Blob) => {
    if (!user?.id) return;

    setUploadingAvatar(true);
    try {
      // Convert blob to file
      const croppedFile = new File([croppedBlob], `avatar-${Date.now()}.jpg`, {
        type: "image/jpeg"
      });

      const { url, error } = await profileService.uploadAvatar(user.id, croppedFile);
      
      if (error) {
        toast({
          title: "Upload Failed",
          description: error,
          variant: "destructive"
        });
        return;
      }

      if (url) {
        toast({
          title: "Success!",
          description: "Your profile photo has been updated",
        });
        
        // Refresh profile to get updated avatar
        await refreshProfile();
      }
    } catch (error) {
      console.error("Avatar upload error:", error);
      toast({
        title: "Upload Failed",
        description: "An unexpected error occurred",
        variant: "destructive"
      });
    } finally {
      setUploadingAvatar(false);
      setSelectedImage(null);
    }
  };

  // Get avatar display - uploaded image or letter fallback
  const getAvatarDisplay = () => {
    if (profile?.avatar_url) {
      return (
        <img 
          src={profile.avatar_url} 
          alt={profile.full_name || "User"} 
          className="w-full h-full object-cover"
        />
      );
    }
    
    // Fallback to letter - Responsive text size
    return (
      <span className="text-3xl sm:text-4xl md:text-5xl font-bold text-white">
        {profile?.full_name?.charAt(0).toUpperCase()}
      </span>
    );
  };

  const activities = [
    { icon: Sparkles, label: "Affirmations", count: stats.affirmationsCount, color: "from-amber-400 to-orange-500", href: "/affirmations" },
    { icon: Brain, label: "Meditations", count: stats.meditationStreak, color: "from-blue-400 to-indigo-500", href: "/meditation" },
    { icon: Heart, label: "Gratitude", count: stats.gratitudeEntries, color: "from-rose-400 to-pink-500", href: "/gratitude" },
    { icon: BookOpen, label: "Journal", count: stats.journalEntries, color: "from-teal-400 to-cyan-500", href: "/journaling" },
    { icon: Eye, label: "Visualizations", count: 4, color: "from-purple-400 to-violet-500", href: "/visualization" },
    { icon: ImageIcon, label: "Vision Boards", count: 1, color: "from-fuchsia-400 to-pink-500", href: "/vision-board" },
    { icon: Target, label: "Habits", count: stats.habitsActive, color: "from-green-400 to-emerald-500", href: "/habits" }
  ];

  const achievements = [
    { title: "First Steps", description: "Created your first affirmation", unlocked: true, icon: Sparkles },
    { title: "Meditation Master", description: "7-day meditation streak", unlocked: stats.meditationStreak >= 7, icon: Brain },
    { title: "Grateful Heart", description: "10 gratitude entries", unlocked: stats.gratitudeEntries >= 10, icon: Heart },
    { title: "Journaling Pro", description: "Write 20 journal entries", unlocked: stats.journalEntries >= 20, icon: BookOpen },
    { title: "Habit Hero", description: "30-day habit streak", unlocked: stats.totalStreaks >= 30, icon: Target },
    { title: "Vision Architect", description: "Create 5 vision boards", unlocked: false, icon: ImageIcon }
  ];

  const totalAchievements = achievements.filter(a => a.unlocked).length;
  const achievementProgress = (totalAchievements / achievements.length) * 100;

  const scrollCarousel = (direction: "left" | "right") => {
    const container = document.getElementById("activities-carousel");
    if (!container) return;

    const cardWidth = container.offsetWidth / (window.innerWidth >= 1024 ? 4 : 2);
    const scrollAmount = direction === "left" ? -cardWidth : cardWidth;
    
    container.scrollBy({
      left: scrollAmount,
      behavior: "smooth"
    });
  };

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    setScrollPosition(e.currentTarget.scrollLeft);
  };

  // Dynamic plan display with proper capitalization and icon
  const getPlanDisplay = () => {
    // 🔍 LIFETIME DETECTION: Check profile data
    if (!profile) return 'Member';
    
    const plan = profile.plan?.toLowerCase();
    const subType = profile.subscription_type?.toLowerCase();
    
    console.log('[Profile] Plan detection:', {
      plan,
      subType,
      subscription_status: profile.subscription_status
    });
    
    // Check for lifetime membership
    if (plan === 'lifetime' || subType === 'lifetime') {
      return 'Lifetime';
    }
    
    // Map other plan types
    const planNames: Record<string, string> = {
      free: 'Free',
      premium: 'Premium'
    };
    
    return planNames[plan || 'free'] || 'Member';
  };

  const isPremiumOrHigher = useMemo(() => {
    if (!profile) return false;
    
    const plan = profile.plan?.toLowerCase();
    const subType = profile.subscription_type?.toLowerCase();
    
    // Premium or higher includes: premium plans AND lifetime
    return (
      (plan && plan !== 'free') || 
      (subType && subType !== 'free') ||
      plan === 'lifetime' ||
      subType === 'lifetime'
    );
  }, [profile]);

  return (
    <AppLayout hideTopMenu>
      <div className="p-4 pb-20 lg:pb-4 space-y-4">
        {/* Avatar Crop Modal */}
        {selectedImage && (
          <AvatarCropModal
            open={showCropModal}
            onClose={() => {
              setShowCropModal(false);
              setSelectedImage(null);
            }}
            imageSrc={selectedImage}
            onCropComplete={handleCropComplete}
          />
        )}

        {/* FORCE REFRESH BUTTON */}
        {user && (
          <Card className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950/20 dark:to-purple-950/20 border-2 border-blue-200 dark:border-blue-800">
            <CardContent className="p-3">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <h3 className="text-sm font-semibold text-blue-900 dark:text-blue-200">
                    🔄 Profile Data Sync
                  </h3>
                  <p className="text-xs text-blue-700 dark:text-blue-300 mt-1">
                    Click to refresh your profile with the latest role and plan information
                  </p>
                </div>
                <Button
                  onClick={handleForceRefresh}
                  disabled={refreshing}
                  size="sm"
                  className="gap-2 bg-blue-600 hover:bg-blue-700"
                >
                  {refreshing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Refreshing...
                    </>
                  ) : (
                    <>
                      <RotateCcw className="w-4 h-4" />
                      Force Refresh
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Header Section - Responsive Layout */}
        <div className="relative">
          {/* Edit Button - Small Circle in Top-Right */}
          <Link href="/settings" className="absolute top-0 right-0 z-10">
            <Button 
              size="icon" 
              className="h-10 w-10 rounded-full bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:hover:bg-white/90 dark:text-slate-900 shadow-lg"
              aria-label="Edit profile settings"
            >
              <Settings className="w-5 h-5" />
            </Button>
          </Link>

          {/* Avatar and Info Container */}
          <div className="flex items-start gap-3 sm:gap-4 md:gap-6">
            {/* Back Button - Reduced Margin */}
            <button
              onClick={() => router.back()}
              className="hover:bg-muted rounded-xl p-2 transition-colors flex-shrink-0 mt-1"
              aria-label="Go back"
            >
              <ArrowLeft className="w-5 h-5 sm:w-6 sm:h-6 text-muted-foreground hover:text-foreground transition-colors" />
            </button>

            {/* Avatar - Responsive Size */}
            <div className="relative group flex-shrink-0">
              <div className="w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 lg:w-32 lg:h-32 rounded-2xl sm:rounded-3xl bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center text-white shadow-2xl border-2 sm:border-4 border-background ring-2 sm:ring-4 ring-background/50 overflow-hidden">
                {getAvatarDisplay()}
                
                {/* Upload overlay on hover */}
                <label 
                  htmlFor="avatar-upload" 
                  className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                >
                  {uploadingAvatar ? (
                    <>
                      <Loader2 className="w-6 h-6 sm:w-8 sm:h-8 text-white animate-spin" />
                      <span className="text-[10px] sm:text-xs text-white mt-2">Uploading...</span>
                    </>
                  ) : (
                    <>
                      <Camera className="w-6 h-6 sm:w-8 sm:h-8 text-white" />
                      <span className="text-[10px] sm:text-xs text-white mt-2">Change Photo</span>
                    </>
                  )}
                </label>
                <input
                  id="avatar-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarChange}
                  className="hidden"
                  disabled={uploadingAvatar}
                />
              </div>
            </div>

            {/* User Info Container */}
            <div className="flex-1 min-w-0 pt-1">
              {/* Name and Email */}
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-foreground truncate">
                {profile?.full_name}
              </h1>
              <p className="text-sm sm:text-base text-muted-foreground mt-1 truncate">{user?.email}</p>
              
              <div className="flex flex-wrap items-center gap-2 mt-2">
                {isAuthLoading || !profile ? (
                   <Badge variant="outline" className="gap-1.5 px-2.5 py-1 text-xs sm:text-sm whitespace-nowrap">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      <span className="font-medium">Loading...</span>
                   </Badge>
                ) : (
                  <Badge variant="outline" className="gap-1.5 px-2.5 py-1 text-xs sm:text-sm whitespace-nowrap">
                    {isPremiumOrHigher && <Crown className="w-3 h-3 sm:w-3.5 sm:h-3.5" />}
                    <span className="capitalize font-medium">{getPlanDisplay()}</span>
                  </Badge>
                )}
                <Badge variant="outline" className="gap-1.5 px-2.5 py-1 text-xs sm:text-sm whitespace-nowrap">
                  <Flame className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-orange-500" />
                  <span className="font-medium">{stats.currentStreak} Day Streak</span>
                </Badge>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Card className="shadow-xl hover:shadow-2xl transition-all border-2 hover:border-brand-primary/30 aspect-square">
            <CardContent className="h-full flex flex-col items-center justify-center p-4 space-y-2">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center shadow-lg">
                <TrendingUp className="w-8 h-8 text-white" />
              </div>
              <p className="text-4xl font-bold text-foreground">{stats.totalStreaks}</p>
              <p className="text-sm text-muted-foreground font-medium text-center">Total Streak Days</p>
            </CardContent>
          </Card>
          
          <Card className="shadow-xl hover:shadow-2xl transition-all border-2 hover:border-brand-primary/30 aspect-square">
            <CardContent className="h-full flex flex-col items-center justify-center p-4 space-y-2">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-orange-400 to-red-500 flex items-center justify-center shadow-lg">
                <Flame className="w-8 h-8 text-white" />
              </div>
              <p className="text-4xl font-bold text-foreground">{stats.meditationStreak}</p>
              <p className="text-sm text-muted-foreground font-medium text-center">Meditation Streak</p>
            </CardContent>
          </Card>
          
          <Card className="shadow-xl hover:shadow-2xl transition-all border-2 hover:border-brand-primary/30 aspect-square">
            <CardContent className="h-full flex flex-col items-center justify-center p-4 space-y-2">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center shadow-lg">
                <Calendar className="w-8 h-8 text-white" />
              </div>
              <p className="text-4xl font-bold text-foreground">{stats.journalEntries}</p>
              <p className="text-sm text-muted-foreground font-medium text-center">Journal Entries</p>
            </CardContent>
          </Card>
          
          <Card className="shadow-xl hover:shadow-2xl transition-all border-2 hover:border-brand-primary/30 aspect-square">
            <CardContent className="h-full flex flex-col items-center justify-center p-4 space-y-2">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-yellow-400 to-amber-500 flex items-center justify-center shadow-lg">
                <Award className="w-8 h-8 text-white" />
              </div>
              <p className="text-4xl font-bold text-foreground">{totalAchievements}/{achievements.length}</p>
              <p className="text-sm text-muted-foreground font-medium text-center">Achievements</p>
            </CardContent>
          </Card>
        </div>

        {/* Activities Carousel */}
        <Card className="shadow-xl border-2">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-2xl font-bold text-foreground">Your Activities</h3>
                <p className="text-sm text-muted-foreground mt-1">Track your progress across all practices</p>
              </div>
              <Badge variant="outline" className="px-3 py-1">{activities.length} Tools</Badge>
            </div>

            {/* Carousel Container */}
            <div className="relative group">
              {/* Left Arrow */}
              <Button
                variant="ghost"
                size="icon"
                className="absolute left-0 top-1/2 -translate-y-1/2 z-10 h-12 w-12 rounded-full bg-background/80 backdrop-blur-sm shadow-lg border-2 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-background"
                onClick={() => scrollCarousel("left")}
                aria-label="Scroll left"
              >
                <ChevronLeft className="w-6 h-6" />
              </Button>

              {/* Scrollable Container */}
              <div
                id="activities-carousel"
                className="flex gap-3 overflow-x-auto scrollbar-hide scroll-smooth snap-x snap-mandatory"
                onScroll={handleScroll}
                style={{
                  scrollbarWidth: "none",
                  msOverflowStyle: "none"
                }}
              >
                {activities.map((activity, index) => {
                  const Icon = activity.icon;
                  return (
                    <Link key={index} href={activity.href} className="snap-start flex-shrink-0 w-[calc(50%-6px)] lg:w-[calc(25%-9px)]">
                      <Card className="group hover:shadow-2xl transition-all cursor-pointer border-2 hover:border-brand-primary/40 h-full hover:scale-105">
                        <CardContent className="p-4 space-y-3 h-full flex flex-col">
                          <div className="flex items-center justify-between">
                            <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${activity.color} flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform`}>
                              <Icon className="w-7 h-7 text-white" />
                            </div>
                            <span className="text-3xl font-bold text-foreground">
                              {activity.count}
                            </span>
                          </div>
                          <div className="flex-1 flex items-end">
                            <p className="text-base font-semibold text-foreground group-hover:text-brand-primary transition-colors">
                              {activity.label}
                            </p>
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  );
                })}
              </div>

              {/* Right Arrow */}
              <Button
                variant="ghost"
                size="icon"
                className="absolute right-0 top-1/2 -translate-y-1/2 z-10 h-12 w-12 rounded-full bg-background/80 backdrop-blur-sm shadow-lg border-2 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-background"
                onClick={() => scrollCarousel("right")}
                aria-label="Scroll right"
              >
                <ChevronRight className="w-6 h-6" />
              </Button>
            </div>

            <div className="flex justify-center gap-2 pt-1">
              {activities.map((_, index) => (
                <div
                  key={index}
                  className={`h-2 rounded-full transition-all ${
                    Math.floor(scrollPosition / 200) === index
                      ? "w-8 bg-brand-primary"
                      : "w-2 bg-muted"
                  }`}
                />
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Achievements Section */}
        <Card className="shadow-xl border-2">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <h3 className="text-2xl font-bold text-foreground flex items-center gap-2">
                  <Trophy className="w-6 h-6 text-brand-primary" />
                  Achievements
                </h3>
                <p className="text-sm text-muted-foreground">
                  Unlock rewards as you progress on your journey
                </p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-foreground">{Math.round(achievementProgress)}%</p>
                <p className="text-xs text-muted-foreground">Complete</p>
              </div>
            </div>

            <Progress value={achievementProgress} className="h-3" />

            <div className="grid sm:grid-cols-2 gap-3">
              {achievements.map((achievement, index) => {
                const Icon = achievement.icon;
                return (
                  <div
                    key={index}
                    className={`p-4 rounded-2xl border-2 transition-all ${
                      achievement.unlocked
                        ? "bg-gradient-to-br from-brand-primary/10 to-brand-secondary/10 border-brand-primary/40 shadow-lg hover:shadow-xl"
                        : "bg-muted/30 border-border opacity-60"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md ${
                        achievement.unlocked 
                          ? "bg-gradient-to-br from-brand-primary to-brand-secondary" 
                          : "bg-muted"
                      }`}>
                        <Icon className={`w-6 h-6 ${achievement.unlocked ? "text-white" : "text-muted-foreground"}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-foreground text-base">
                          {achievement.title}
                        </h4>
                        <p className="text-sm text-muted-foreground mt-1">
                          {achievement.description}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Upgrade CTA */}
        {checkingPlan ? (
          <Card className="bg-gradient-to-br from-purple-600 via-pink-600 to-purple-700 text-white shadow-2xl overflow-hidden relative border-0">
            <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxjaXJjbGUgY3g9IjMwIiBjeT0iMzAiIHI9IjIiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLW9wYWNpdHk9Ii4xIi8+PC9nPjwvc3ZnPg==')] opacity-20"></div>
            <CardContent className="p-6 md:p-8 text-center space-y-4 relative">
              <div className="w-20 h-20 rounded-full bg-white/20 backdrop-blur-xl flex items-center justify-center mx-auto ring-4 ring-white/30 shadow-2xl">
                <Loader2 className="w-10 h-10 text-white animate-spin" />
              </div>
              <div className="space-y-3">
                <h3 className="text-3xl font-bold">Updating Your Plan...</h3>
                <p className="text-white/95 max-w-2xl mx-auto text-lg leading-relaxed">
                  We're confirming your subscription. This usually takes just a few seconds.
                </p>
                {retryCount > 0 && (
                  <p className="text-sm text-white/80">
                    Checking... (Attempt {retryCount + 1}/5)
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        ) : profile?.plan === "free" && profile?.subscription_type !== "lifetime" && (
          <Card className="bg-gradient-to-br from-purple-600 via-pink-600 to-purple-700 text-white shadow-2xl overflow-hidden relative border-0">
            <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxjaXJjbGUgY3g9IjMwIiBjeT0iMzAiIHI9IjIiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLW9wYWNpdHk9Ii4xIi8+PC9nPjwvc3ZnPg==')] opacity-20"></div>
            <CardContent className="p-6 md:p-8 text-center space-y-4 relative">
              <div className="w-20 h-20 rounded-full bg-white/20 backdrop-blur-xl flex items-center justify-center mx-auto ring-4 ring-white/30 shadow-2xl">
                <Crown className="w-10 h-10 text-white" />
              </div>
              <div className="space-y-3">
                <h3 className="text-3xl font-bold">Unlock Your Full Potential</h3>
                <p className="text-white/95 max-w-2xl mx-auto text-lg leading-relaxed">
                  Upgrade to Premium for advanced visualization sessions, AI-powered journaling insights, vision board creator, habit tracking, and unlimited cloud storage.
                </p>
              </div>
              <Link href="/pricing">
                <Button size="lg" className="bg-white text-purple-600 hover:bg-white/90 shadow-2xl gap-2 px-8 py-6 text-lg font-semibold">
                  Upgrade to Premium
                  <ArrowRight className="w-5 h-5" />
                </Button>
              </Link>
            </CardContent>
          </Card>
        )}
      </div>

      <style jsx global>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </AppLayout>
  );
}
