import { ReactNode, useState, useEffect, useMemo } from "react";
import type React from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { Button } from "@/components/ui/button";
import { 
  Home,
  Compass,
  Bot,
  RotateCcw,
  BookOpen,
  User,
  Settings,
  HelpCircle,
  FileText,
  LogOut,
  Crown,
  Award,
  Heart,
  Bell,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Pin,
  PinOff,
  Calendar,
  ShieldAlert,
  Menu,
  X,
  Sunrise,
  Zap,
  Target,
  Loader2,
  AlertTriangle,
  RefreshCw,
  WifiOff
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { Brain, Eye, Image as ImageIcon } from "lucide-react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetTrigger
} from "@/components/ui/sheet";
import { profileService } from "@/services/profileService";
import { Footer } from "@/components/Footer";
import { useI18n } from "@/contexts/I18nContext";
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useOnlineStatus } from "@/hooks/use-online-status";
import { memo } from "react";

interface AppLayoutProps {
  children: React.ReactNode;
  hideTopMenu?: boolean;
  headerBorderless?: boolean;
  fullBleed?: boolean;
  noBottomSafeArea?: boolean;
}

interface NavItem {
  href: string;
  icon: React.ElementType;
  label: string;
  isPrimary?: boolean;
  isAdmin?: boolean;
}

// Memoize heavy components to prevent unnecessary re-renders
const MemoizedDropdownMenu = memo(function UserDropdown({ 
  profile, 
  user, 
  isRefreshingProfile,
  handleRefreshProfile, 
  handleLogout,
  t
}: any) {
  const isAdminRole = (role?: string | null) => {
    const r = (role || "").toString().trim().toLowerCase();
    return ["admin", "owner", "superadmin"].includes(r);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="rounded-full">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center text-white font-bold ring-2 ring-background">
            {profile?.full_name?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase() || t('user.profile', "User")}</div>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <div className="px-3 py-2 space-y-1">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-foreground">{profile?.full_name || user?.email?.split('@')[0] || t('user.profile', "User")}</p>
            <button onClick={handleRefreshProfile} disabled={isRefreshingProfile} className="p-1 hover:bg-muted rounded-md" title={t('user.refreshProfile', "Refresh profile")}>
              <RefreshCw className={cn("w-3 h-3 text-muted-foreground", isRefreshingProfile && "animate-spin")} />
            </button>
          </div>
          <p className="text-xs text-muted-foreground">{user?.email || t('common.loading', "Loading...")}</p>
          <Badge variant="outline" className="mt-2 gap-1">
            {(isAdminRole(profile?.role) || (profile?.plan && profile.plan !== "free") || profile?.subscription_type === "lifetime") && (
              <Crown className="w-3 h-3" />
            )}
            <span className="capitalize">
              {isAdminRole(profile?.role) 
                ? t('user.adminAccess', "Admin (Full Access)")
                : profile?.subscription_type === "lifetime" || profile?.plan === "lifetime"
                ? t('user.lifetimePlan', "Lifetime Plan")
                : profile?.subscription_type || profile?.plan || t('user.freePlan', "free")} 
              {!isAdminRole(profile?.role) && profile?.subscription_type !== "lifetime" && profile?.plan !== "lifetime" && " " + t('user.plan', "Plan")}
            </span>
          </Badge>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/profile" className="flex items-center gap-3 cursor-pointer">
            <User className="w-4 h-4" />
            <span>{t('user.profile', "My Profile")}</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/settings" className="flex items-center gap-3 cursor-pointer">
            <Settings className="w-4 h-4" />
            <span>{t('user.settings', "Settings")}</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleLogout} className="flex items-center gap-3 cursor-pointer text-red-600">
          <LogOut className="w-4 h-4" />
          <span>{t('user.signOut', "Log Out")}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
});

export function AppLayout({ children, hideTopMenu = false, headerBorderless = false, fullBleed = false, noBottomSafeArea = false }: AppLayoutProps) {
  const router = useRouter();
  const { user, profile, logout, loading, refreshProfile } = useUniversalAuth();
  const isOnline = useOnlineStatus();
  const { t, language, dir } = useI18n();
  const [loadingTimedOut, setLoadingTimedOut] = useState(false);
  const [isRefreshingProfile, setIsRefreshingProfile] = useState(false);
  const { toast } = useToast();

  const navigationItems: NavItem[] = [
    { href: "/explore", icon: Compass, label: t('nav.explore', "Explore") },
    { href: "/ai-coach", icon: Sparkles, label: t('nav.aiCoach', "TWL AI"), isPrimary: true },
    { href: "/pillars", icon: Target, label: t('nav.pillars', "6 Pillars") },
  ];

  const mainNavLinks = [
    {
      href: "/",
      icon: Sunrise,
      label: t('nav.today', "Today"),
    },
    {
      href: "/explore",
      icon: Compass,
      label: t('nav.explore', "Explore"),
    },
  ];

  const secondaryNavLinks = [
    {
      href: "/journaling",
      icon: Heart,
      label: t('nav.journal'),
    },
  ];

  // Reduce timeout to show content faster
  useEffect(() => {
    let timer: NodeJS.Timeout | null = null;
    if (loading && !user) {
      timer = setTimeout(() => {
        setLoadingTimedOut(true);
      }, 5000);
    } else {
      setLoadingTimedOut(false);
    }
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [loading, user]);

  const handleRetry = () => {
    setLoadingTimedOut(false);
    refreshProfile();
  };

  const handleRefreshProfile = async () => {
    if (!user || isRefreshingProfile) return;
    
    setIsRefreshingProfile(true);
    try {
      await refreshProfile();
      toast({
        title: t('user.profileUpdated', "Profile updated"),
        description: t('user.profileUpdatedDesc', "Your plan information has been refreshed")
      });
    } catch (error) {
      toast({
        title: t('user.refreshFailed', "Refresh failed"),
        description: t('user.refreshFailedDesc', "Could not refresh profile. Please try again."),
        variant: "destructive"
      });
    } finally {
      setTimeout(() => setIsRefreshingProfile(false), 1000);
    }
  };

  const [isNavigating, setIsNavigating] = useState(false);
  const [activeRoute, setActiveRoute] = useState(router.pathname);
  
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const [isDesktopMoreOpen, setIsDesktopMoreOpen] = useState(false);
  const [toolQuery, setToolQuery] = useState("");
  const [pinnedTools, setPinnedTools] = useState<string[]>([]);
  
  useEffect(() => {
    try {
      const raw = localStorage.getItem("pinned-tools");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setPinnedTools(parsed);
      }
    } catch { /* ignore */ }
  }, []);

  const togglePinTool = (href: string) => {
    setPinnedTools(prev => {
      const exists = prev.includes(href);
      const next = exists ? prev.filter(h => h !== href) : [...prev, href];
      try {
        localStorage.setItem("pinned-tools", JSON.stringify(next));
      } catch {}
      if (user?.id) {
        void profileService.updatePreferences(user.id, { pinned_tools: next });
      }
      return next;
    });
  };

  const isToolPinned = (href: string) => pinnedTools.includes(href);

  // Optimize tool preferences loading
  useEffect(() => {
    if (!user?.id) return;
    
    (async () => {
      try {
        const prefs = await profileService.getPreferences(user.id);
        const server = Array.isArray(prefs.pinned_tools) ? prefs.pinned_tools : [];
        let local: string[] = [];
        try {
          const raw = localStorage.getItem("pinned-tools");
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) local = parsed;
          }
        } catch {}
        const merged = Array.from(new Set([...(local || []), ...server]));
        setPinnedTools(merged);
        localStorage.setItem("pinned-tools", JSON.stringify(merged));
      } catch (error) {
        console.warn("Failed to sync pinned tools:", error);
      }
    })();
  }, [user?.id]);

  type ToolItem = { href: string; label: string; icon: React.ElementType };
  const wellnessTools: ToolItem[] = [
    { href: "/quick-reset", label: t('exercises.quickReset.title', "Quick Reset"), icon: Zap },
    { href: "/journaling", label: t('exercises.journaling.title', "Journaling"), icon: BookOpen },
    { href: "/habits", label: t('exercises.habits.title', "Habits"), icon: Calendar },
    { href: "/gratitude", label: t('exercises.gratitude.title', "Gratitude"), icon: Heart },
    { href: "/visualization", label: t('exercises.visualization.title', "Visualization"), icon: Eye },
    { href: "/affirmations", label: t('exercises.affirmations.title', "Affirmations"), icon: Sparkles },
    { href: "/meditation", label: t('exercises.meditation.title', "Meditation"), icon: Brain },
    { href: "/vision-board", label: t('exercises.visionBoard.title', "Vision Board"), icon: ImageIcon }
  ];

  const normalizedQuery = toolQuery.trim().toLowerCase();
  const filteredTools = wellnessTools.filter(t => t.label.toLowerCase().includes(normalizedQuery));
  const pinnedFiltered = filteredTools.filter(t => isToolPinned(t.href));
  const othersFiltered = filteredTools.filter(t => !isToolPinned(t.href));

  const isAdminRole = (role?: string | null) => {
    const r = (role || "").toString().trim().toLowerCase();
    return ["admin", "owner", "superadmin"].includes(r);
  };

  useEffect(() => {
    const handleRouteChangeStart = () => setIsNavigating(true);
    const handleRouteChangeComplete = (url: string) => {
      setActiveRoute(url);
      setIsNavigating(false);
    };
    const handleRouteChangeError = () => setIsNavigating(false);

    router.events.on('routeChangeStart', handleRouteChangeStart);
    router.events.on('routeChangeComplete', handleRouteChangeComplete);
    router.events.on('routeChangeError', handleRouteChangeError);
    setActiveRoute(router.pathname);

    return () => {
      router.events.off('routeChangeStart', handleRouteChangeStart);
      router.events.off('routeChangeComplete', handleRouteChangeComplete);
      router.events.off('routeChangeError', handleRouteChangeError);
    };
  }, [router]);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ message?: string }>).detail;
      try {
        if (detail?.message) {
          window.sessionStorage.setItem("twl-ai-handoff", JSON.stringify({ message: detail.message }));
        }
      } catch {}
      router.push("/ai-coach");
    };
    if (typeof window !== "undefined") {
      window.addEventListener("twl-ai:open", handler as EventListener);
    }
    return () => {
      if (typeof window !== "undefined") {
        window.removeEventListener("twl-ai:open", handler as EventListener);
      }
    };
  }, [router]);

  // Use router.pathname directly instead of state to avoid hydration mismatch
  const isActive = (path: string) => {
    if (path === "/") {
      return router.pathname === "/" || router.pathname === "/today";
    }
    return router.pathname.startsWith(path);
  };

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  if (loading && !user) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-background text-foreground" dir={dir}>
        {loadingTimedOut ? (
           <div className="text-center p-4">
             <AlertTriangle className="mx-auto h-12 w-12 text-destructive" />
             <h2 className="mt-4 text-xl font-semibold">{t('loading.takingLonger', "Loading is taking longer than expected")}</h2>
             <p className="mt-2 text-muted-foreground">{t('loading.checkConnection', "Please check your connection and try refreshing.")}</p>
             <Button onClick={handleRetry} className="mt-6">
               <RefreshCw className="mr-2 h-4 w-4" />
               {t('common.retry', "Retry")}
             </Button>
           </div>
        ) : (
          <>
            <Loader2 className="h-10 w-10 animate-spin text-brand-primary" />
            <p className="mt-4 text-muted-foreground">{t('common.loading', "Loading...")}</p>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background app-shell" dir={dir}>
      {!isOnline && (
        <Alert variant="destructive" className="fixed top-16 left-1/2 -translate-x-1/2 z-[60] w-[calc(100%-2rem)] max-w-md rounded-lg shadow-lg" suppressHydrationWarning>
          <WifiOff className="h-4 w-4" />
          <AlertDescription className="ml-2">
            {t('offline.message', "You're offline. Some features may be limited.")}
          </AlertDescription>
        </Alert>
      )}
      {!hideTopMenu && (
        <header className={cn("sticky top-0 z-50 w-full bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60", !headerBorderless && "border-b")}>
          <div className="container flex h-16 items-center justify-between px-4">
            <div className="flex items-center gap-6">
              <Link href="/" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center text-white font-bold ring-2 ring-background shadow-lg">
                  <span className="text-sm">TWL</span>
                </div>
                <div className="hidden sm:block">
                  <h2 className="text-base font-bold leading-none">{t('common.appName', "Thrive Wealthy Life")}</h2>
                  <p className="text-xs text-muted-foreground">{t('nav.tagline', "Transform Your Mindset")}</p>
                </div>
              </Link>
            </div>

            {/* Desktop Navigation - Fixed centering for all languages */}
            <nav className="hidden lg:flex items-center gap-1 absolute inset-x-0 justify-center pointer-events-none">
              <div className="flex items-center gap-1 pointer-events-auto">
                {navigationItems.map((item) => (
                  <Link key={item.href} href={item.href}>
                    <Button
                      id={item.isPrimary ? "twl-ai" : undefined}
                      variant={isActive(item.href) ? "secondary" : "ghost"}
                      size="sm"
                      className={cn(
                        "gap-2 transition-all duration-200",
                        isActive(item.href) && "bg-brand-primary/10 text-brand-primary hover:bg-brand-primary/20",
                        item.isPrimary && "bg-gradient-to-r from-brand-primary to-brand-secondary text-white hover:opacity-90"
                      )}
                      suppressHydrationWarning
                    >
                      <item.icon className="w-4 h-4" />
                      <span>{item.label}</span>
                      {item.isPrimary && <Sparkles className="w-3 h-3" />}
                    </Button>
                  </Link>
                ))}

                <Sheet open={isDesktopMoreOpen} onOpenChange={setIsDesktopMoreOpen}>
                  <SheetTrigger asChild>
                    <Button variant="ghost" size="sm" className="gap-2">
                      <Menu className="w-4 h-4" />
                      <span>{t('nav.more', "More")}</span>
                    </Button>
                  </SheetTrigger>
                  <SheetContent side="right" className="w-[500px] sm:w-[600px]">
                    <SheetHeader>
                      <SheetTitle className="text-2xl bg-clip-text text-transparent bg-gradient-to-r from-brand-primary to-brand-secondary">
                        {t('nav.wellnessTools', "Wellness & Coaching Tools")}
                      </SheetTitle>
                      <SheetDescription>
                        {t('nav.wellnessToolsDesc', "Explore our comprehensive suite of mindset and wellness tools")}
                      </SheetDescription>
                    </SheetHeader>
                    <div className="mt-6">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          value={toolQuery}
                          onChange={(e) => setToolQuery(e.target.value)}
                          placeholder={t('nav.searchTools', "Search tools...")}
                          aria-label={t('nav.searchTools', "Search tools")}
                          className="pl-10 h-11"
                        />
                      </div>
                    </div>
                  </SheetContent>
                </Sheet>

                {isAdminRole(profile?.role) && (
                  <Link href="/admin">
                    <Button
                      variant={isActive("/admin") ? "secondary" : "ghost"}
                      size="sm"
                      className={cn("gap-2", isActive("/admin") && "bg-brand-primary/10 text-brand-primary")}
                      suppressHydrationWarning
                    >
                      <ShieldAlert className="w-4 h-4" />
                      <span>{t('user.adminAccess', "Admin")}</span>
                    </Button>
                  </Link>
                )}
              </div>
            </nav>

            <div className="flex items-center gap-2 relative z-10">
              <MemoizedDropdownMenu
                profile={profile}
                user={user}
                isRefreshingProfile={isRefreshingProfile}
                handleRefreshProfile={handleRefreshProfile}
                handleLogout={handleLogout}
                t={t}
              />
            </div>
          </div>
        </header>
      )}

      <main className={cn("transition-all duration-300", fullBleed ? "p-0 m-0" : "container mx-auto max-w-7xl px-0 md:px-4 py-0 md:py-4")}>
        {children}
        {!noBottomSafeArea && <div aria-hidden className="block lg:hidden h-[calc(3.75rem+env(safe-area-inset-bottom,0px))]" />}
      </main>

      {!hideTopMenu && <div className="hidden lg:block"><Footer /></div>}

      <nav className="fixed bottom-0 left-0 right-0 z-50 border-t bg-background lg:hidden shadow-lg rounded-t-2xl">
        <div className="flex items-center justify-around h-16 px-2 pb-[env(safe-area-inset-bottom,0px)]">
          {mainNavLinks.map((item) => (
            <Link key={item.href} href={item.href} className="flex-1">
              <Button 
                variant="ghost" 
                className={cn(
                  "flex flex-col items-center justify-center h-full gap-1 w-full rounded-lg",
                  isActive(item.href) && "text-brand-primary bg-brand-primary/10"
                )} 
                suppressHydrationWarning
              >
                <item.icon className="w-6 h-6" />
                <span className="text-xs font-medium">{item.label}</span>
              </Button>
            </Link>
          ))}
          <Link href="/ai-coach" className="flex-1 flex justify-center">
            <Button 
              id="twl-ai" 
              className={cn(
                "w-14 h-14 rounded-full shadow-lg bg-gradient-to-br from-brand-primary to-brand-secondary text-white -mt-4 ring-4 ring-background"
              )} 
              suppressHydrationWarning
            >
              <Sparkles className="w-7 h-7" />
            </Button>
          </Link>
          {secondaryNavLinks.map((item) => (
             <Link key={item.href} href={item.href} className="flex-1">
             <Button 
               variant="ghost" 
               className={cn(
                 "flex flex-col items-center justify-center h-full gap-1 w-full rounded-lg",
                 isActive(item.href) && "text-brand-primary bg-brand-primary/10"
               )} 
               suppressHydrationWarning
             >
               <item.icon className="w-6 h-6" />
               <span className="text-xs font-medium">{item.label}</span>
             </Button>
           </Link>
          ))}
           <div className="flex-1">
            <Sheet open={isMoreOpen} onOpenChange={setIsMoreOpen}>
              <SheetTrigger asChild>
                <Button 
                  variant="ghost" 
                  className="flex flex-col items-center justify-center h-full gap-1 w-full rounded-lg"
                >
                  <Menu className="w-6 h-6" />
                  <span className="text-xs font-medium">{t('nav.more')}</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="bottom" className="rounded-t-2xl pb-[env(safe-area-inset-bottom)+20px]">
                <SheetHeader className="text-center">
                  <SheetTitle>{t('nav.wellnessTools')}</SheetTitle>
                </SheetHeader>
                <div className="grid grid-cols-4 gap-4 p-4">
                  {wellnessTools.map(tool => (
                    <Link key={tool.href} href={tool.href} onClick={() => setIsMoreOpen(false)}>
                       <div className="flex flex-col items-center gap-2">
                        <Button variant="outline" size="icon" className="w-14 h-14 rounded-xl">
                          <tool.icon className="w-6 h-6" />
                        </Button>
                        <span className="text-xs text-center">{tool.label}</span>
                       </div>
                    </Link>
                  ))}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </nav>
    </div>
  );
}
