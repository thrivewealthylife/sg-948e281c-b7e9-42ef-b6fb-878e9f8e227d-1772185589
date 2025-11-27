import { ReactNode, useState, useEffect, useMemo } from "react";
import type React from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { Sidebar } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { ThemeSwitch } from "@/components/ThemeSwitch";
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
  RefreshCw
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
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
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
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/contexts/I18nContext";
import { useToast } from "@/hooks/use-toast";

interface AppLayoutProps {
  children: React.ReactNode;
  hideTopMenu?: boolean;
  headerBorderless?: boolean;
  fullBleed?: boolean;
  noBottomSafeArea?: boolean;
}

// Define the type for navigation items
interface NavItem {
  href: string;
  icon: React.ElementType;
  label: string;
  isPrimary?: boolean;
  isAdmin?: boolean;
}

const navigationItems: NavItem[] = [
  { href: "/explore", icon: Compass, label: "Explore" },
  { href: "/ai-coach", icon: Sparkles, label: "TWL AI", isPrimary: true },
  { href: "/pillars", icon: Target, label: "6 Pillars" },
];

const mainNavLinks = [
  {
    href: "/today",
    icon: Sunrise,
    label: "Today",
  },
  {
    href: "/explore",
    icon: Compass,
    label: "Explore",
  },
  {
    href: "/ai-coach",
    icon: Sparkles,
    label: "TWL AI",
  },
  {
    href: "/quick-reset",
    icon: Zap,
    label: "Quick Reset",
  },
];

const secondaryNavLinks = [
  {
    href: "/gratitude",
    icon: Sparkles,
    label: "Gratitude Journal",
  },
];

export function AppLayout({ children, hideTopMenu = false, headerBorderless = false, fullBleed = false, noBottomSafeArea = false }: AppLayoutProps) {
  const router = useRouter();
  const { user, profile, logout, isLoading, checkUser } = useAuth();
  const { lang, dir } = useI18n();
  const [loadingTimedOut, setLoadingTimedOut] = useState(false);
  const [isRefreshingProfile, setIsRefreshingProfile] = useState(false);
  const { toast } = useToast();

  // CRITICAL FIX: Simplified profile loading check - just need user and profile object
  const hasProfileData = Boolean(user && profile);

  useEffect(() => {
    let timer: NodeJS.Timeout | null = null;
    if (isLoading) {
      timer = setTimeout(() => {
        setLoadingTimedOut(true);
      }, 8000);
    } else {
      setLoadingTimedOut(false);
    }
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [isLoading]);

  const handleRetry = () => {
    setLoadingTimedOut(false);
    // No hard reload; let auth context retry naturally
  };

  const handleRefreshProfile = async () => {
    if (!user || isRefreshingProfile) return;
    
    setIsRefreshingProfile(true);
    try {
      await checkUser();
      toast({
        title: "Profile updated",
        description: "Your plan information has been refreshed"
      });
    } catch (error) {
      toast({
        title: "Refresh failed",
        description: "Could not refresh profile. Please try again.",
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
    } catch {
      /* ignore */
    }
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

  // Merge server preferences for pinned tools when user logs in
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
        try {
          localStorage.setItem("pinned-tools", JSON.stringify(merged));
        } catch {}
        if (server.length !== merged.length) {
          await profileService.updatePreferences(user.id, { pinned_tools: merged });
        }
      } catch {
        // ignore preference sync errors
      }
    })();
  }, [user?.id]);

  // Add wellness tools list for the More sheet (exclude Settings, Today, Explore)
  type ToolItem = { href: string; label: string; icon: React.ElementType };
  const wellnessTools: ToolItem[] = [
    { href: "/quick-reset", label: "Quick Reset", icon: Zap },
    { href: "/documents", label: "Documents", icon: FileText },
    { href: "/habits", label: "Habits", icon: Calendar },
    { href: "/gratitude", label: "Gratitude", icon: Heart },
    { href: "/visualization", label: "Visualization", icon: Eye },
    { href: "/affirmations", label: "Affirmations", icon: Sparkles },
    { href: "/meditation", label: "Meditation", icon: Brain },
    { href: "/vision-board", label: "Vision Board", icon: ImageIcon }
  ];

  // Derived lists based on query and pinning
  const normalizedQuery = toolQuery.trim().toLowerCase();
  const filteredTools = wellnessTools.filter(t => t.label.toLowerCase().includes(normalizedQuery));
  const pinnedFiltered = filteredTools.filter(t => isToolPinned(t.href));
  const othersFiltered = filteredTools.filter(t => !isToolPinned(t.href));

  // Accept admin-like roles
  const isAdminRole = (role?: string | null) => {
    const r = (role || "").toString().trim().toLowerCase();
    return ["admin", "owner", "superadmin"].includes(r);
  };

  // Add admin navigation item dynamically
  const navItems: NavItem[] = isAdminRole(profile?.role) 
    ? [...navigationItems, { href: "/admin", icon: ShieldAlert, label: "Admin", isAdmin: true }]
    : navigationItems;

  // Handle router events to prevent flickering
  useEffect(() => {
    const handleRouteChangeStart = () => {
      setIsNavigating(true);
    };

    const handleRouteChangeComplete = (url: string) => {
      setActiveRoute(url);
      setIsNavigating(false);
    };

    const handleRouteChangeError = () => {
      setIsNavigating(false);
    };

    router.events.on('routeChangeStart', handleRouteChangeStart);
    router.events.on('routeChangeComplete', handleRouteChangeComplete);
    router.events.on('routeChangeError', handleRouteChangeError);

    // Initialize active route
    setActiveRoute(router.pathname);

    return () => {
      router.events.off('routeChangeStart', handleRouteChangeStart);
      router.events.off('routeChangeComplete', handleRouteChangeComplete);
      router.events.off('routeChangeError', handleRouteChangeError);
    };
  }, [router]);

  // Global bridge: open TWL AI with a message using a custom event (preview-safe)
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

  const isActive = (path: string) => {
    if (path === "/today") {
      return activeRoute === "/today";
    }
    return activeRoute.startsWith(path);
  };

  const handleLogout = () => {
    logout();
    router.push("/welcome");
  };

  const appStyle = useMemo(() => {
    return {} as React.CSSProperties;
  }, []);

  // OPTIMIZED: Only show loader on FIRST load when we have NO user yet
  // Once we have a user object (even without full profile), show the UI
  // The profile will load instantly from cache via AuthContext
  if (isLoading && !user) {
    return (
      <div
        className="min-h-screen w-full flex flex-col items-center justify-center bg-background text-foreground"
        dir={dir}
      >
        {loadingTimedOut ? (
           <div className="text-center p-4">
             <AlertTriangle className="mx-auto h-12 w-12 text-destructive" />
             <h2 className="mt-4 text-xl font-semibold">Loading is taking longer than expected</h2>
             <p className="mt-2 text-muted-foreground">There might be a connection issue. You can refresh the page or try again shortly.</p>
             <Button onClick={handleRetry} className="mt-6">
               <RefreshCw className="mr-2 h-4 w-4" />
               Dismiss
             </Button>
           </div>
        ) : (
          <>
            <Loader2 className="h-10 w-10 animate-spin text-brand-primary" />
            <p className="mt-4 text-muted-foreground">Loading your profile...</p>
          </>
        )}
      </div>
    );
  }

  // CRITICAL: Once we have a user, ALWAYS show the UI
  // Profile might still be loading, but that's fine - it will populate from cache
  // The UI shows "Loading..." badge while profile is being fetched
  return (
    <div
      className="min-h-screen bg-background app-shell"
      style={appStyle}
    >
      {!hideTopMenu && (
        <>
          {/* Single Unified Top Navigation Bar */}
          <header className={cn("sticky top-0 z-50 w-full bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60", !headerBorderless && "border-b")}>
            <div className="container flex h-16 items-center justify-between px-4">
              {/* Left: Logo */}
              <div className="flex items-center gap-6">
                <Link href="/today" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center text-white font-bold ring-2 ring-background shadow-lg">
                    <span className="text-sm">TWL</span>
                  </div>
                  <div className="hidden sm:block">
                    <h2 className="text-base font-bold leading-none">Thrive Wealthy Life</h2>
                    <p className="text-xs text-muted-foreground">Transform Your Mindset</p>
                  </div>
                </Link>
              </div>

              {/* Center: Main Navigation - Desktop */}
              <nav className="hidden lg:flex items-center gap-1 absolute left-1/2 -translate-x-1/2">
                <div className="max-w-4xl mx-auto flex items-center gap-1 px-4">
                  {navigationItems.map((item) => {
                    const Icon = item.icon;
                    const active = isActive(item.href);
                    
                    return (
                      <Link key={item.href} href={item.href}>
                        <Button
                          id={item.isPrimary ? "twl-ai" : undefined}
                          variant={active ? "secondary" : "ghost"}
                          size="sm"
                          className={cn(
                            "gap-2 transition-all duration-200",
                            active && "bg-brand-primary/10 text-brand-primary hover:bg-brand-primary/20",
                            item.isPrimary && "bg-gradient-to-r from-brand-primary to-brand-secondary text-white hover:opacity-90"
                          )}
                        >
                          <Icon className="w-4 h-4" />
                          <span>{item.label}</span>
                          {item.isPrimary && <Sparkles className="w-3 h-3" />}
                        </Button>
                      </Link>
                    );
                  })}

                  {/* More Menu - Desktop */}
                  <Sheet open={isDesktopMoreOpen} onOpenChange={setIsDesktopMoreOpen}>
                    <SheetTrigger asChild>
                      <Button variant="ghost" size="sm" className="gap-2">
                        <Menu className="w-4 h-4" />
                        <span>More</span>
                      </Button>
                    </SheetTrigger>
                    <SheetContent side="right" className="w-[500px] sm:w-[600px]">
                      <SheetHeader>
                        <SheetTitle className="text-2xl bg-clip-text text-transparent bg-gradient-to-r from-brand-primary to-brand-secondary">
                          Wellness & Coaching Tools
                        </SheetTitle>
                        <SheetDescription>
                          Explore our comprehensive suite of mindset and wellness tools
                        </SheetDescription>
                      </SheetHeader>

                      <div className="mt-6">
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          <Input
                            value={toolQuery}
                            onChange={(e) => setToolQuery(e.target.value)}
                            placeholder="Search tools..."
                            aria-label="Search tools"
                            className="pl-10 h-11"
                          />
                        </div>
                      </div>

                      <div className="mt-6 space-y-4">
                        <AnimatePresence initial={false}>
                          {pinnedFiltered.length > 0 && normalizedQuery.length === 0 && (
                            <motion.div
                              key="pinned"
                              initial={{ opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: 8 }}
                              transition={{ duration: 0.2 }}
                              className="space-y-3"
                            >
                              <h4 className="text-sm font-semibold text-foreground px-1">Pinned Tools</h4>
                              <div className="grid grid-cols-3 gap-3">
                                {pinnedFiltered.map((tool) => {
                                  const Icon = tool.icon;
                                  const active = isActive(tool.href);
                                  return (
                                    <Link
                                      key={`pinned-${tool.href}`}
                                      href={tool.href}
                                      onClick={() => setIsDesktopMoreOpen(false)}
                                      aria-label={tool.label}
                                    >
                                      <motion.div
                                        whileHover={{ y: -2, scale: 1.02 }}
                                        whileTap={{ scale: 0.98 }}
                                        className="group relative rounded-2xl p-[1px] bg-gradient-to-br from-brand-primary/40 to-brand-secondary/40"
                                      >
                                        <div className={cn(
                                          "rounded-2xl bg-background/95 backdrop-blur p-4 flex flex-col items-center gap-3 border transition-all",
                                          active ? "border-brand-primary/40 shadow-lg shadow-brand-primary/20" : "border-border/60"
                                        )}>
                                          <button
                                            type="button"
                                            aria-label={isToolPinned(tool.href) ? "Unpin tool" : "Pin tool"}
                                            className={cn(
                                              "absolute top-2 right-2 z-10 rounded-md p-1.5 transition-colors",
                                              "bg-background/80 border border-border/60 hover:bg-muted"
                                            )}
                                            onClick={(e) => {
                                              e.preventDefault();
                                              e.stopPropagation();
                                              togglePinTool(tool.href);
                                            }}
                                          >
                                            {isToolPinned(tool.href) ? (
                                              <Pin className="w-3.5 h-3.5 text-brand-primary" />
                                            ) : (
                                              <PinOff className="w-3.5 h-3.5 text-muted-foreground" />
                                            )}
                                          </button>

                                          <div className={cn(
                                            "w-14 h-14 rounded-xl flex items-center justify-center shadow-inner transition-colors",
                                            active ? "bg-brand-primary/20" : "bg-muted/70"
                                          )}>
                                            <Icon className={cn("w-7 h-7", active ? "text-brand-primary" : "text-foreground")} />
                                          </div>
                                          <span className="text-sm font-medium text-center leading-tight">{tool.label}</span>
                                        </div>
                                      </motion.div>
                                    </Link>
                                  );
                                })}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>

                        <div className="space-y-3">
                          <h4 className="text-sm font-semibold text-foreground px-1">All Tools</h4>
                          <div className="grid grid-cols-3 gap-3">
                            {othersFiltered.map((tool) => {
                              const Icon = tool.icon;
                              const active = isActive(tool.href);
                              return (
                                <Link
                                  key={tool.href}
                                  href={tool.href}
                                  onClick={() => setIsDesktopMoreOpen(false)}
                                  aria-label={tool.label}
                                >
                                  <motion.div
                                    whileHover={{ y: -2, scale: 1.02 }}
                                    whileTap={{ scale: 0.98 }}
                                    className="group relative rounded-2xl p-[1px] bg-gradient-to-br from-brand-primary/30 to-brand-secondary/30"
                                  >
                                    <div className={cn(
                                      "rounded-2xl bg-background/95 backdrop-blur p-4 flex flex-col items-center gap-3 border transition-all",
                                      active ? "border-brand-primary/40 shadow-lg shadow-brand-primary/20" : "border-border/60",
                                      "group-hover:shadow-xl"
                                    )}>
                                      <button
                                        type="button"
                                        aria-label={isToolPinned(tool.href) ? "Unpin tool" : "Pin tool"}
                                        className={cn(
                                          "absolute top-2 right-2 z-10 rounded-md p-1.5 transition-colors",
                                          "bg-background/80 border border-border/60 hover:bg-muted"
                                        )}
                                        onClick={(e) => {
                                          e.preventDefault();
                                          e.stopPropagation();
                                          togglePinTool(tool.href);
                                        }}
                                      >
                                        {isToolPinned(tool.href) ? (
                                          <Pin className="w-3.5 h-3.5 text-brand-primary" />
                                        ) : (
                                          <PinOff className="w-3.5 h-3.5 text-muted-foreground" />
                                        )}
                                      </button>

                                      <div className={cn(
                                        "w-14 h-14 rounded-xl flex items-center justify-center shadow-inner transition-colors",
                                        active ? "bg-brand-primary/20" : "bg-muted/70"
                                      )}>
                                        <Icon className={cn("w-7 h-7", active ? "text-brand-primary" : "text-foreground")} />
                                      </div>
                                      <span className="text-sm font-medium text-center leading-tight">{tool.label}</span>
                                    </div>
                                  </motion.div>
                                </Link>
                              );
                            })}
                            {othersFiltered.length === 0 && pinnedFiltered.length === 0 && (
                              <div className="col-span-3 text-center text-sm text-muted-foreground py-8">
                                No tools match your search.
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </SheetContent>
                  </Sheet>

                  {/* Admin Link - Desktop */}
                  {isAdminRole(profile?.role) && (
                    <Link href="/admin">
                      <Button
                        variant={isActive("/admin") ? "secondary" : "ghost"}
                        size="sm"
                        className={cn(
                          "gap-2 transition-all duration-200",
                          isActive("/admin") && "bg-brand-primary/10 text-brand-primary hover:bg-brand-primary/20"
                        )}
                      >
                        <ShieldAlert className="w-4 h-4" />
                        <span>Admin</span>
                      </Button>
                    </Link>
                  )}
                </div>
              </nav>

              {/* Right: Profile Dropdown */}
              <div className="flex items-center gap-2 relative z-10">
                {/* Profile Dropdown with Settings */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="rounded-full">
                      <div className="w-9 h-9 rounded-full bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center text-white font-bold ring-2 ring-background">
                        {profile?.full_name?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase() || "U"}
                      </div>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-64">
                    <div className="px-3 py-2 space-y-1">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold text-foreground">{profile?.full_name || user?.email?.split('@')[0] || "User"}</p>
                        <button
                          onClick={handleRefreshProfile}
                          disabled={isRefreshingProfile}
                          className="p-1 hover:bg-muted rounded-md transition-colors"
                          title="Refresh profile"
                        >
                          <RefreshCw className={cn("w-3 h-3 text-muted-foreground", isRefreshingProfile && "animate-spin")} />
                        </button>
                      </div>
                      <p className="text-xs text-muted-foreground">{user?.email || "Loading..."}</p>
                      {/* OPTIMIZED: Show plan immediately if available, or minimal loading state */}
                      {profile ? (
                        <Badge variant="outline" className="mt-2 gap-1">
                          {(profile.plan && profile.plan !== "free") && <Crown className="w-3 h-3" />}
                          <span className="capitalize">{profile.subscription_type || profile.plan || "free"} Plan</span>
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="mt-2 gap-1 text-[10px] py-0.5">
                          <span>Free Plan</span>
                        </Badge>
                      )}
                    </div>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild>
                      <Link href="/profile" className="flex items-center gap-3 cursor-pointer">
                        <User className="w-4 h-4" />
                        <div className="flex-1">
                          <p className="text-sm font-medium">My Profile</p>
                          <p className="text-xs text-muted-foreground">View progress & stats</p>
                        </div>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/settings" className="flex items-center gap-3 cursor-pointer">
                        <Settings className="w-4 h-4" />
                        <div className="flex-1">
                          <p className="text-sm font-medium">Settings</p>
                          <p className="text-xs text-muted-foreground">Theme, billing, preferences</p>
                        </div>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild>
                      <Link href="/profile?tab=achievements" className="flex items-center gap-3 cursor-pointer">
                        <Award className="w-4 h-4" />
                        <span>Achievements</span>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/profile?tab=favorites" className="flex items-center gap-3 cursor-pointer">
                        <Heart className="w-4 h-4" />
                        <span>Favorites</span>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild>
                      <Link href="/help" className="flex items-center gap-3 cursor-pointer">
                        <HelpCircle className="w-4 h-4" />
                        <span>Get Help</span>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/legal" className="flex items-center gap-3 cursor-pointer">
                        <FileText className="w-4 h-4" />
                        <span>Legal Terms</span>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={handleLogout} className="flex items-center gap-3 cursor-pointer text-red-600 dark:text-red-400">
                      <LogOut className="w-4 h-4" />
                      <span>Log Out</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </header>
        </>
      )}

      <main 
        className={cn(
          "transition-all duration-300",
          fullBleed ? "p-0 m-0" : "container mx-auto max-w-7xl p-0"
        )}
      >
        {children}
        {!noBottomSafeArea && (
          <div
            aria-hidden
            className="block lg:hidden h-[calc(3.75rem+env(safe-area-inset-bottom,0px))]"
          />
        )}
      </main>

      {!hideTopMenu && (
        <div className="hidden lg:block">
          <Footer />
        </div>
      )}

      <nav className="fixed bottom-0 left-0 right-0 z-50 border-t bg-background lg:hidden shadow-2xl rounded-t-3xl overflow-visible">
        <div className="flex items-center justify-around h-20 px-2 relative pb-[env(safe-area-inset-bottom,0px)] pl-[env(safe-area-inset-left,0px)] pr-[env(safe-area-inset-right,0px)]">
          <div className="absolute inset-0 bg-gradient-to-t from-background/50 to-transparent pointer-events-none" />
          
          {mainNavLinks.slice(0, 2).map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            
            return (
              <Link key={item.href} href={item.href} className="flex-1 relative z-10">
                <Button
                  variant="ghost"
                  className={cn(
                    "flex flex-col items-center justify-center h-full gap-1.5 w-full transition-all duration-300 rounded-2xl",
                    "hover:bg-muted/50 active:scale-95",
                    active && "text-brand-primary bg-brand-primary/5",
                    isNavigating && "opacity-50 cursor-not-allowed"
                  )}
                  disabled={isNavigating}
                >
                  <div className={cn(
                    "relative transition-all duration-300",
                    active && "scale-110"
                  )}>
                    <Icon className={cn(
                      "w-7 h-7 transition-all duration-300",
                      active && "fill-brand-primary/20 stroke-[2.5]"
                    )} />
                    {active && (
                      <div className="absolute inset-0 bg-brand-primary rounded-full animate-ping opacity-20" />
                    )}
                  </div>
                  <span className={cn(
                    "text-[11px] font-medium transition-all duration-300",
                    active && "font-semibold"
                  )}>
                    {item.label}
                  </span>
                </Button>
              </Link>
            );
          })}
          
          <Link href="/ai-coach" className="flex-1 flex justify-center relative z-10">
            <div className="relative -top-6 z-20 flex flex-col items-center">
              <Button
                id="twl-ai"
                className={cn(
                  "w-16 h-16 rounded-full shadow-2xl relative overflow-hidden",
                  "bg-gradient-to-br from-brand-primary via-brand-accent to-brand-secondary",
                  "hover:scale-110 active:scale-100",
                  "transition-all duration-300 ease-out",
                  "ring-4 ring-background",
                  isNavigating && "opacity-50 scale-95 cursor-not-allowed"
                )}
                disabled={isNavigating}
              >
                <div className="absolute inset-0 bg-gradient-to-tr from-white/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                
                {isActive("/ai-coach") && (
                  <div className="absolute inset-0 bg-brand-primary rounded-full animate-ping opacity-20" />
                )}
                
                <Sparkles className="w-8 h-8 text-white relative z-10 drop-shadow-lg" />
              </Button>
              
              <p className={cn(
                "text-[10px] font-semibold text-center mt-2 whitespace-nowrap transition-all duration-300",
                isActive("/ai-coach") && "text-brand-primary scale-105"
              )}>
                TWL AI
              </p>
            </div>
          </Link>

          {(() => {
            const item = secondaryNavLinks[0];
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link key={item.href} href={item.href} className="flex-1 relative z-10">
                <Button
                  variant="ghost"
                  className={cn(
                    "flex flex-col items-center justify-center h-full gap-1.5 w-full transition-all duration-300 rounded-2xl",
                    "hover:bg-muted/50 active:scale-95",
                    active && "text-brand-primary bg-brand-primary/5",
                    isNavigating && "opacity-50 cursor-not-allowed"
                  )}
                  disabled={isNavigating}
                >
                  <div className={cn(
                    "relative transition-all duration-300",
                    active && "scale-110"
                  )}>
                    <Icon className={cn(
                      "w-7 h-7 transition-all duration-300",
                      active && "fill-brand-primary/20 stroke-[2.5]"
                    )} />
                    {active && (
                      <div className="absolute inset-0 bg-brand-primary/20 blur-xl rounded-full animate-pulse" />
                    )}
                  </div>
                  <span className={cn(
                    "text-[11px] font-medium transition-all duration-300",
                    active && "font-semibold"
                  )}>
                    Journal
                  </span>
                </Button>
              </Link>
            );
          })()}

          <div className="flex-1 relative z-10">
            <Sheet open={isMoreOpen} onOpenChange={setIsMoreOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  className={cn(
                    "flex flex-col items-center justify-center h-full gap-1.5 w-full transition-all duration-300 rounded-2xl",
                    "hover:bg-muted/50 active:scale-95"
                  )}
                  aria-label="Open tools menu"
                >
                  <div className="relative transition-all duration-300">
                    <Menu className="w-7 h-7" />
                  </div>
                  <span className="text-[11px] font-medium">More</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="bottom" className="rounded-t-3xl pb-[calc(env(safe-area-inset-bottom)+20px)] pt-4 bg-gradient-to-b from-brand-primary/10 to-background border-t-2 border-brand-primary/20">
                <div className="mx-auto max-w-md">
                  <div className="mx-auto mb-3 h-1.5 w-14 rounded-full bg-foreground/15" aria-hidden />
                </div>

                <SheetHeader className="text-center">
                  <SheetTitle className="bg-clip-text text-transparent bg-gradient-to-r from-brand-primary to-brand-secondary text-xl">
                    Wellness Tools
                  </SheetTitle>
                  <SheetDescription>Mindset & MD5Hasher::hash($password);
        $this->assertMatchesRegularExpression('/^[a-f0-9]{32}$/', $hash);
    }

    public function testHashWithSalt(): void
    {
        $password = 'password';
        $salt = 'salt';
        $hasher = new MD5Hasher();
        $hash = $hasher->hash($password, $salt);
        $this->assertMatchesRegularExpression('/^[a-f0-9]{32}$/', $hash);
    }

    public function testCheck(): void
    {
        $password = 'password';
        $hash = md5($password);
        $hasher = new MD5Hasher();
        $this->assertTrue($hasher->check($password, $hash));
    }

    public function testCheckWithSalt(): void
    {
        $password = 'password';
        $salt = 'salt';
        $hash = md5($salt . $password);
        $hasher = new MD5Hasher();
        $this->assertTrue($hasher->check($password, $hash, $salt));
    }

    public function testCheckReturnsFalseOnInvalidHash(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->check($password, $hash));
    }

    public function testCheckReturnsFalseOnMismatchedHash(): void
    {
        $password = 'password';
        $hash = md5('different-password');
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->check($password, $hash));
    }

    public function testCheckReturnsFalseOnMismatchedSalt(): void
    {
        $password = 'password';
        $salt = 'salt';
        $hash = md5('different-salt' . $password);
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->check($password, $hash, 'different-salt'));
    }

    public function testNeedsRehash(): void
    {
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->needsRehash(md5('password')));
    }

    public function testNeedsRehashReturnsFalseForInvalidHash(): void
    {
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->needsRehash('invalid-hash'));
    }

    public function testCheckHashedPassword(): void
    {
        $password = 'password';
        $hash = md5($password);
        $hasher = new MD5Hasher();
        $this->assertTrue($hasher->checkHashedPassword($password, $hash));
    }

    public function testCheckHashedPasswordWithSalt(): void
    {
        $password = 'password';
        $salt = 'salt';
        $hash = md5($salt . $password);
        $hasher = new MD5Hasher();
        $this->assertTrue($hasher->checkHashedPassword($password, $hash, $salt));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHash(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnMismatchedHash(): void
    {
        $password = 'password';
        $hash = md5('different-password');
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnMismatchedSalt(): void
    {
        $password = 'password';
        $salt = 'salt';
        $hash = md5('different-salt' . $password);
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidPassword(): void
    {
        $password = 'password';
        $hash = md5($password);
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidPasswordWithSalt(): void
    {
        $password = 'password';
        $salt = 'salt';
        $hash = md5($salt . $password);
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, $salt));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidSalt(): void
    {
        $password = 'password';
        $hash = md5($password);
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidSaltWithPassword(): void
    {
        $password = 'password';
        $salt = 'salt';
        $hash = md5($salt . $password);
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithSalt(): void
    {
        $password = 'password';
        $salt = 'salt';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, $salt));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidPasswordWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = md5('different-password');
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidPasswordWithInvalidHash(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidSaltWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = md5('different-password');
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidSaltWithInvalidHash(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidPasswordWithInvalidHashAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidPasswordWithInvalidHash(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidPasswordWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = md5('different-password');
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidPasswordWithInvalidHashAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPassword(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword('different-password', $hash));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher = new MD5Hasher();
        $this->assertFalse($hasher->checkHashedPassword($password, $hash, 'different-salt'));
    }

    public function testCheckHashedPasswordReturnsFalseOnInvalidHashWithInvalidPasswordAndInvalidSalt(): void
    {
        $password = 'password';
        $hash = 'invalid-hash';
        $hasher =