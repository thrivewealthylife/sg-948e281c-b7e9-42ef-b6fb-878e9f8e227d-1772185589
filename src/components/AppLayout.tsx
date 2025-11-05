import { ReactNode } from "react";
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
  Sparkles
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

interface AppLayoutProps {
  children: ReactNode;
  hideTopMenu?: boolean;
}

const navigationItems = [
  { href: "/today", icon: Home, label: "Today" },
  { href: "/explore", icon: Compass, label: "Program" },
  { href: "/ai-coach", icon: Bot, label: "TWL AI", isPrimary: true },
  { href: "/journaling", icon: BookOpen, label: "Journal" },
  { href: "/quick-reset", icon: RotateCcw, label: "Quick Fix" }
];

export function AppLayout({ children, hideTopMenu = false }: AppLayoutProps) {
  const router = useRouter();
  const { user, profile, logout, isLoading } = useAuth();

  const isActive = (path: string) => {
    if (path === "/today") {
      return router.pathname === "/today";
    }
    return router.pathname.startsWith(path);
  };

  const handleLogout = () => {
    logout();
    router.push("/welcome");
  };

  // Show loading state ONLY while auth is initializing AND we don't have a user yet
  // This prevents the flash of incomplete UI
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
    <div className="min-h-screen bg-background">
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

      <main className="container mx-auto max-w-7xl">
        {children}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 z-50 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 lg:hidden">
        <div className="relative flex items-center justify-around h-20 px-6">
          {navigationItems.map((item, index) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            
            if (item.isPrimary) {
              return (
                <Link key={item.href} href={item.href} className="absolute left-1/2 -translate-x-1/2 -top-6">
                  <Button
                    size="lg"
                    className={cn(
                      "w-16 h-16 rounded-full shadow-2xl transition-all",
                      active 
                        ? "bg-gradient-to-br from-brand-primary via-brand-secondary to-brand-primary animate-pulse" 
                        : "bg-gradient-to-br from-brand-primary to-brand-secondary hover:scale-110"
                    )}
                  >
                    <div className="flex flex-col items-center gap-1">
                      <Icon className="w-7 h-7 text-white" />
                    </div>
                  </Button>
                  <p className="text-[10px] font-semibold text-center mt-1 text-foreground">
                    {item.label}
                  </p>
                </Link>
              );
            }

            return (
              <Link 
                key={item.href} 
                href={item.href} 
                className={cn(
                  "flex-1",
                  index === 2 && "invisible",
                  index === 1 && "mr-12",
                  index === 3 && "ml-12"
                )}
              >
                <Button
                  variant="ghost"
                  size="sm"
                  className={cn(
                    "flex flex-col items-center justify-center h-full gap-1 px-2 w-full",
                    active && "text-brand-primary"
                  )}
                >
                  <Icon className={cn("w-6 h-6", active && "fill-brand-primary/20")} />
                  <span className="text-[10px] font-medium">{item.label}</span>
                </Button>
              </Link>
            );
          })}
        </div>
      </nav>

      <aside className="hidden lg:block fixed left-0 top-16 bottom-0 w-64 border-r bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 overflow-y-auto">
        <nav className="p-4 space-y-2">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link key={item.href} href={item.href}>
                <Button
                  variant={active ? "secondary" : "ghost"}
                  className={cn(
                    "w-full justify-start gap-3",
                    active && "bg-brand-primary/10 text-brand-primary hover:bg-brand-primary/20",
                    item.isPrimary && "bg-gradient-to-r from-brand-primary to-brand-secondary text-white hover:opacity-90"
                  )}
                >
                  <Icon className="w-5 h-5" />
                  <span className="font-medium">{item.label}</span>
                  {item.isPrimary && <Sparkles className="w-4 h-4 ml-auto" />}
                </Button>
              </Link>
            );
          })}
        </nav>
      </aside>

      <div className="hidden lg:block" style={{ marginLeft: "16rem" }}></div>
    </div>
  );
}
