import { ReactNode, useState, useEffect } from "react";
import type React from "react";
import { useRef } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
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
  Zap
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
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetTrigger
} from "@/components/ui/sheet";

interface AppLayoutProps {
  children: ReactNode;
  hideTopMenu?: boolean;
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
  { href: "/today", icon: Sunrise, label: "Today" },
  { href: "/explore", icon: Sparkles, label: "Program" },
  { href: "/ai-coach", icon: Sparkles, label: "TWL AI", isPrimary: true },
  { href: "/journaling", icon: Heart, label: "Journal" },
  { href: "/quick-reset", icon: Zap, label: "Quick Fix" }
];

export function AppLayout({ children, hideTopMenu = false }: AppLayoutProps) {
  const router = useRouter();
  const { user, profile, logout, isLoading } = useAuth();
  
  // Sidebar state management
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isPinned, setIsPinned] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  // Resizable width state (desktop pinned)
  const COLLAPSED_WIDTH = 80; // px (w-20)
  const DEFAULT_EXPANDED_WIDTH = 256; // px (w-64)
  const MIN_WIDTH = 192; // 12rem
  const MAX_WIDTH = 420; // ~26.25rem
  const [sidebarWidth, setSidebarWidth] = useState<number>(DEFAULT_EXPANDED_WIDTH);
  const widthRef = useRef<number>(DEFAULT_EXPANDED_WIDTH);
  useEffect(() => {
    widthRef.current = sidebarWidth;
  }, [sidebarWidth]);
  
  // Mobile navigation state - ADD THIS
  const [isNavigating, setIsNavigating] = useState(false);
  const [activeRoute, setActiveRoute] = useState(router.pathname);
  const [isMoreOpen, setIsMoreOpen] = useState(false);

  // Add wellness tools list for the More sheet (exclude Settings, Today, Explore)
  type ToolItem = { href: string; label: string; icon: React.ElementType };
  const wellnessTools: ToolItem[] = [
    { href: "/ai-coach", label: "AI Coach", icon: Bot },
    { href: "/meditation", label: "Meditation", icon: Brain },
    { href: "/affirmations", label: "Affirmations", icon: Sparkles },
    { href: "/gratitude", label: "Gratitude", icon: Heart },
    { href: "/journaling", label: "Journal", icon: BookOpen },
    { href: "/habits", label: "Habits", icon: Calendar },
    { href: "/vision-board", label: "Vision Board", icon: ImageIcon },
    { href: "/visualization", label: "Visualization", icon: Eye },
    { href: "/quick-reset", label: "Quick Reset", icon: Zap }
  ];

  // Add admin navigation item dynamically
  const navItems: NavItem[] = profile?.role === "admin" 
    ? [...navigationItems, { href: "/admin", icon: ShieldAlert, label: "Admin", isAdmin: true }]
    : navigationItems;

  // Handle router events to prevent flickering - ADD THIS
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

  // Load saved preferences from localStorage
  useEffect(() => {
    const savedCollapsed = localStorage.getItem("sidebar-collapsed");
    const savedPinned = localStorage.getItem("sidebar-pinned");
    const savedWidth = localStorage.getItem("sidebar-width");
    
    if (savedCollapsed !== null) {
      setIsCollapsed(savedCollapsed === "true");
    }
    if (savedPinned !== null) {
      setIsPinned(savedPinned === "true");
    }
    if (savedWidth) {
      const n = parseInt(savedWidth, 10);
      if (!Number.isNaN(n)) {
        const clamped = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, n));
        setSidebarWidth(clamped);
        widthRef.current = clamped;
      }
    }
  }, []);

  // Save preferences to localStorage
  const toggleCollapsed = () => {
    const newCollapsed = !isCollapsed;
    setIsCollapsed(newCollapsed);
    localStorage.setItem("sidebar-collapsed", String(newCollapsed));
    
    // If collapsing, unpin automatically
    if (newCollapsed && isPinned) {
      setIsPinned(false);
      localStorage.setItem("sidebar-pinned", "false");
    }
  };

  const togglePinned = () => {
    const newPinned = !isPinned;
    setIsPinned(newPinned);
    localStorage.setItem("sidebar-pinned", String(newPinned));
  };

  // UPDATE: Use stable active route state instead of router.pathname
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

  // Determine if sidebar should be expanded (for display purposes)
  const shouldShowExpanded = !isCollapsed || (isCollapsed && !isPinned && isHovered);

  // Drag-to-resize (desktop, when pinned and expanded)
  const startResize = (startX: number) => {
    const onMove = (e: MouseEvent) => {
      const x = e.clientX;
      const next = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, x));
      setSidebarWidth(next);
      widthRef.current = next;
    };
    const onTouchMove = (e: TouchEvent) => {
      const x = e.touches[0]?.clientX ?? 0;
      const next = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, x));
      setSidebarWidth(next);
      widthRef.current = next;
    };
    const stop = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", stop);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", stop);
      localStorage.setItem("sidebar-width", String(widthRef.current));
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", stop);
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", stop);
  };

  const onHandleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!isPinned || !shouldShowExpanded) return;
    startResize(e.clientX);
  };
  const onHandleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!isPinned || !shouldShowExpanded) return;
    const x = e.touches[0]?.clientX ?? 0;
    startResize(x);
  };

  // Compute current offset used for main margin (lg breakpoint applied via CSS)
  const currentSidebarOffset = shouldShowExpanded ? sidebarWidth : COLLAPSED_WIDTH;

  // Show loading state ONLY while auth is initializing AND we don't have a user yet
  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        {!hideTopMenu && (
          <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
            <div className="container flex h-16 items-center justify-between px-4">
              <div className="flex items-center gap-4">
                <div className="w-9 h-9 rounded-full bg-muted animate-pulse"></div>
                <div className="hidden md:block w-32 h-6 bg-muted animate-pulse rounded"></div>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-lg bg-muted animate-pulse"></div>
                <div className="w-10 h-10 rounded-lg bg-muted animate-pulse"></div>
              </div>
            </div>
          </header>
        )}
        <main className="container mx-auto max-w-7xl flex items-center justify-center min-h-[calc(100vh-4rem)]">
          <div className="text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-brand-primary to-brand-secondary animate-pulse mx-auto"></div>
            <p className="text-sm text-muted-foreground">Loading your profile...</p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen bg-background app-shell"
      style={
        {
          // Used by CSS to apply main offset only on lg screens
          "--app-sidebar-offset": `${currentSidebarOffset}px`,
        } as React.CSSProperties
      }
    >
      {!hideTopMenu && (
        <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
          <div className="container flex h-16 items-center justify-between px-4">
            <div className="flex items-center gap-4">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="rounded-full">
                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center text-white font-bold shadow-lg ring-2 ring-background ring-offset-2">
                      {profile?.full_name?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase() || "U"}
                    </div>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-64">
                  <div className="px-3 py-2 space-y-1">
                    <p className="text-sm font-semibold text-foreground">{profile?.full_name || "User"}</p>
                    <p className="text-xs text-muted-foreground">{user?.email || "Loading..."}</p>
                    <Badge variant="outline" className="mt-2 gap-1">
                      {profile?.plan !== "free" && <Crown className="w-3 h-3" />}
                      <span className="capitalize">{profile?.plan || 'free'} Plan</span>
                    </Badge>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/profile" className="flex items-center gap-3 cursor-pointer">
                      <User className="w-4 h-4" />
                      <div className="flex-1">
                        <p className="text-sm font-medium">Profile</p>
                        <p className="text-xs text-muted-foreground">Progress & achievements</p>
                      </div>
                    </Link>
                  </DropdownMenuItem>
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
                    <Link href="/settings" className="flex items-center gap-3 cursor-pointer">
                      <Settings className="w-4 h-4" />
                      <span>Settings</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/settings?tab=notifications" className="flex items-center gap-3 cursor-pointer">
                      <Bell className="w-4 h-4" />
                      <span>Notifications</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/settings?tab=billing" className="flex items-center gap-3 cursor-pointer">
                      <Crown className="w-4 h-4" />
                      <span>Billing</span>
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

              <div className="hidden md:block">
                <h2 className="text-lg font-bold text-foreground">Thrive Wealthy Life</h2>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <ThemeSwitch />
              <Link href="/settings">
                <Button variant="ghost" size="icon">
                  <Settings className="w-5 h-5" />
                </Button>
              </Link>
            </div>
          </div>
        </header>
      )}

      <main 
        className={cn(
          "container mx-auto max-w-7xl transition-all duration-300 main-offset"
        )}
      >
        {children}
      </main>

      {/* Mobile Bottom Navigation - ENHANCED VERSION WITH BIGGER ICONS */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 border bg-background/95 backdrop-blur-lg supports-[backdrop-filter]:bg-background/60 lg:hidden shadow-2xl rounded-t-3xl overflow-visible">
        <div className="flex items-center justify-around h-20 px-2 relative pb-[max(env(safe-area-inset-bottom),0px)] pl-[max(env(safe-area-inset-left),0px)] pr-[max(env(safe-area-inset-right),0px)]">
          {/* Gradient overlay for premium feel */}
          <div className="absolute inset-0 bg-gradient-to-t from-background/50 to-transparent pointer-events-none" />
          
          {navItems.slice(0, 2).map((item) => {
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
                    {item.label}
                  </span>
                </Button>
              </Link>
            );
          })}
          
          {/* Center Primary Button - TWL AI with enhanced visuals */}
          <Link href="/ai-coach" className="flex-1 flex justify-center relative z-10">
            <div className="relative -top-6 z-20 flex flex-col items-center">
              <Button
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
                {/* Animated gradient overlay */}
                <div className="absolute inset-0 bg-gradient-to-tr from-white/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                
                {/* Pulsing glow effect */}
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

          {/* Right side: Journal + More (replace Quick Fix with More) */}
          {/* Journaling button (kept) */}
          {(() => {
            const item = navItems[3];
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
                    {item.label}
                  </span>
                </Button>
              </Link>
            );
          })()}

          {/* More sheet trigger */}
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
              <SheetContent side="bottom" className="rounded-t-3xl pb-[calc(env(safe-area-inset-bottom)+20px)]">
                <SheetHeader>
                  <SheetTitle>Tools</SheetTitle>
                  <SheetDescription>Mindset & wellness</SheetDescription>
                </SheetHeader>
                <div className="grid grid-cols-3 gap-4 pt-4">
                  {wellnessTools.map((tool) => {
                    const Icon = tool.icon;
                    const active = isActive(tool.href);
                    return (
                      <Link
                        key={tool.href}
                        href={tool.href}
                        onClick={() => setIsMoreOpen(false)}
                        className={cn(
                          "flex flex-col items-center gap-2 p-3 rounded-xl border transition-all",
                          active ? "border-brand-primary/40 bg-brand-primary/5 text-brand-primary" : "border-border hover:bg-muted/60"
                        )}
                      >
                        <div className={cn(
                          "w-12 h-12 rounded-xl flex items-center justify-center",
                          active ? "bg-brand-primary/20" : "bg-muted"
                        )}>
                          <Icon className={cn("w-6 h-6", active ? "text-brand-primary" : "text-foreground")} />
                        </div>
                        <span className="text-xs font-medium text-center">{tool.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </nav>

      {/* Desktop Sidebar */}
      <TooltipProvider>
        <aside 
          className={cn(
            "hidden lg:block fixed left-0 top-16 bottom-0 border-r bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 overflow-hidden transition-all duration-300 z-40"
          )}
          style={{
            width: shouldShowExpanded ? `${sidebarWidth}px` : `${COLLAPSED_WIDTH}px`,
          }}
          onMouseEnter={() => !isPinned && setIsHovered(true)}
          onMouseLeave={() => !isPinned && setIsHovered(false)}
        >
          {/* Sidebar Header with Controls */}
          <div className={cn(
            "flex items-center justify-between p-4 border-b",
            !shouldShowExpanded && "justify-center"
          )}>
            {shouldShowExpanded && (
              <span className="text-sm font-semibold text-muted-foreground">Navigation</span>
            )}
            <div className="flex items-center gap-1">
              {shouldShowExpanded && !isCollapsed && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={togglePinned}
                    >
                      {isPinned ? (
                        <Pin className="w-4 h-4" />
                      ) : (
                        <PinOff className="w-4 h-4" />
                      )}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="right">
                    {isPinned ? "Unpin sidebar" : "Pin sidebar"}
                  </TooltipContent>
                </Tooltip>
              )}
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={toggleCollapsed}
                  >
                    {isCollapsed ? (
                      <ChevronRight className="w-4 h-4" />
                    ) : (
                      <ChevronLeft className="w-4 h-4" />
                    )}
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="right">
                  {isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
                </TooltipContent>
              </Tooltip>
            </div>
          </div>

          {/* Navigation Items */}
          <nav className="p-4 space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              
              const buttonContent = (
                <Button
                  variant={active ? "secondary" : "ghost"}
                  className={cn(
                    "w-full transition-all duration-200",
                    shouldShowExpanded ? "justify-start gap-3" : "justify-center",
                    active && "bg-brand-primary/10 text-brand-primary hover:bg-brand-primary/20",
                    item.isPrimary && "bg-gradient-to-r from-brand-primary to-brand-secondary text-white hover:opacity-90"
                  )}
                >
                  <Icon className="w-5 h-5 flex-shrink-0" />
                  {shouldShowExpanded && (
                    <>
                      <span className="font-medium">{item.label}</span>
                      {item.isPrimary && <Sparkles className="w-4 h-4 ml-auto" />}
                    </>
                  )}
                </Button>
              );

              if (!shouldShowExpanded) {
                return (
                  <Tooltip key={item.href}>
                    <TooltipTrigger asChild>
                      <Link href={item.href}>
                        {buttonContent}
                      </Link>
                    </TooltipTrigger>
                    <TooltipContent side="right">
                      {item.label}
                    </TooltipContent>
                  </Tooltip>
                );
              }

              return (
                <Link key={item.href} href={item.href}>
                  {buttonContent}
                </Link>
              );
            })}
          </nav>

          {/* Resize Handle (desktop, pinned + expanded) */}
          {isPinned && shouldShowExpanded && (
            <div
              className="absolute right-0 top-0 h-full w-1 bg-border/30 hover:bg-border hover:w-1.5 cursor-col-resize transition-all group/handle"
              onMouseDown={onHandleMouseDown}
              onTouchStart={onHandleTouchStart}
              aria-label="Resize sidebar"
              role="separator"
            >
              {/* Visual grip indicator on hover */}
              <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-1 bg-brand-primary/0 group-hover/handle:bg-brand-primary/50 transition-colors" />
            </div>
          )}
        </aside>
      </TooltipProvider>
    </div>
  );
}
