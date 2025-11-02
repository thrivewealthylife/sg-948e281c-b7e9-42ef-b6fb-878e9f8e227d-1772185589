
import { ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useAuth } from "@/contexts/AuthContext";
import { ThemeSwitch } from "@/components/ThemeSwitch";
import { Button } from "@/components/ui/button";
import { 
  Sparkles, 
  Brain, 
  Eye, 
  Heart, 
  BookOpen, 
  ImageIcon, 
  Target,
  LayoutDashboard,
  User,
  Settings,
  LogOut,
  Crown,
  Menu,
  X
} from "lucide-react";
import { useState } from "react";

interface AppLayoutProps {
  children: ReactNode;
}

interface NavItem {
  icon: typeof Sparkles;
  label: string;
  href: string;
  requiredPlan?: "free" | "premium" | "lifetime";
  badge?: string;
}

export function AppLayout({ children }: AppLayoutProps) {
  const router = useRouter();
  const { user, logout, hasAccess } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const mainNavItems: NavItem[] = [
    { icon: LayoutDashboard, label: "Dashboard", href: "/" },
    { icon: Sparkles, label: "Affirmations", href: "/affirmations" },
    { icon: Brain, label: "Meditation", href: "/meditation" },
    { icon: Heart, label: "Gratitude", href: "/gratitude" },
    { icon: Eye, label: "Visualization", href: "/visualization", requiredPlan: "premium" },
    { icon: BookOpen, label: "Journaling", href: "/journaling", requiredPlan: "premium" },
    { icon: ImageIcon, label: "Vision Board", href: "/vision-board", requiredPlan: "premium" },
    { icon: Target, label: "Habits", href: "/habits", requiredPlan: "premium" }
  ];

  const bottomNavItems: NavItem[] = [
    { icon: User, label: "Profile", href: "/profile" },
    { icon: Settings, label: "Settings", href: "/settings" }
  ];

  const isActive = (href: string) => {
    if (href === "/") return router.pathname === "/";
    return router.pathname.startsWith(href);
  };

  const canAccess = (item: NavItem) => {
    if (!item.requiredPlan) return true;
    return hasAccess(item.requiredPlan);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 lg:border-r lg:border-border bg-card">
        <div className="flex flex-col flex-grow pt-5 pb-4 overflow-y-auto">
          <div className="flex items-center flex-shrink-0 px-4 mb-6">
            <Link href="/" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center shadow-lg">
                <Sparkles className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-foreground">Thrive Wealthy</h1>
                <p className="text-xs text-muted-foreground">Life Coach</p>
              </div>
            </Link>
          </div>

          {user && (
            <div className="px-4 mb-6">
              <div className="flex items-center gap-3 p-3 rounded-xl bg-gradient-to-r from-brand-primary/10 to-brand-secondary/10 border border-brand-primary/20">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center text-white font-semibold">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{user.name}</p>
                  <div className="flex items-center gap-1">
                    {user.plan !== "free" && <Crown className="w-3 h-3 text-brand-primary" />}
                    <span className="text-xs text-muted-foreground capitalize">{user.plan}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          <nav className="flex-1 px-3 space-y-1">
            {mainNavItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              const hasItemAccess = canAccess(item);
              const locked = !hasItemAccess;

              return (
                <Link
                  key={item.href}
                  href={hasItemAccess ? item.href : "/settings"}
                  className={`group flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                    active
                      ? "bg-brand-primary text-white shadow-lg shadow-brand-primary/25"
                      : locked
                      ? "text-muted-foreground hover:bg-muted/50 opacity-60"
                      : "text-foreground hover:bg-muted"
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <span className="flex-1">{item.label}</span>
                  {locked && (
                    <Crown className="w-4 h-4 text-brand-primary" />
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="px-3 space-y-1 border-t border-border pt-4">
            {bottomNavItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`group flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                    active
                      ? "bg-brand-primary text-white shadow-lg shadow-brand-primary/25"
                      : "text-foreground hover:bg-muted"
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <span className="flex-1">{item.label}</span>
                </Link>
              );
            })}
            <button
              onClick={logout}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-foreground hover:bg-muted transition-all"
            >
              <LogOut className="w-5 h-5 shrink-0" />
              <span className="flex-1 text-left">Sign Out</span>
            </button>
          </div>
        </div>
      </div>

      <div className="lg:pl-64 flex flex-col min-h-screen">
        <div className="sticky top-0 z-10 flex-shrink-0 flex h-16 bg-card border-b border-border lg:hidden">
          <button
            type="button"
            className="px-4 text-foreground focus:outline-none"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
          <div className="flex-1 flex items-center justify-center">
            <Link href="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <span className="font-bold text-foreground">Thrive</span>
            </Link>
          </div>
          <div className="px-4 flex items-center">
            <ThemeSwitch />
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 z-40 bg-background">
            <div className="flex flex-col h-full">
              <div className="flex items-center justify-between p-4 border-b border-border">
                <Link href="/" className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center">
                    <Sparkles className="w-5 h-5 text-white" />
                  </div>
                  <span className="font-bold text-foreground">Thrive Wealthy Life</span>
                </Link>
                <button onClick={() => setMobileMenuOpen(false)}>
                  <X className="h-6 w-6" />
                </button>
              </div>

              {user && (
                <div className="p-4">
                  <div className="flex items-center gap-3 p-3 rounded-xl bg-gradient-to-r from-brand-primary/10 to-brand-secondary/10 border border-brand-primary/20">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center text-white font-semibold">
                      {user.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{user.name}</p>
                      <div className="flex items-center gap-1">
                        {user.plan !== "free" && <Crown className="w-3 h-3 text-brand-primary" />}
                        <span className="text-xs text-muted-foreground capitalize">{user.plan}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <nav className="flex-1 px-4 py-4 overflow-y-auto space-y-1">
                {mainNavItems.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);
                  const hasItemAccess = canAccess(item);
                  const locked = !hasItemAccess;

                  return (
                    <Link
                      key={item.href}
                      href={hasItemAccess ? item.href : "/settings"}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`group flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium transition-all ${
                        active
                          ? "bg-brand-primary text-white shadow-lg shadow-brand-primary/25"
                          : locked
                          ? "text-muted-foreground hover:bg-muted/50 opacity-60"
                          : "text-foreground hover:bg-muted"
                      }`}
                    >
                      <Icon className="w-5 h-5 shrink-0" />
                      <span className="flex-1">{item.label}</span>
                      {locked && (
                        <Crown className="w-4 h-4 text-brand-primary" />
                      )}
                    </Link>
                  );
                })}
              </nav>

              <div className="px-4 py-4 space-y-1 border-t border-border">
                {bottomNavItems.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`group flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium transition-all ${
                        active
                          ? "bg-brand-primary text-white shadow-lg shadow-brand-primary/25"
                          : "text-foreground hover:bg-muted"
                      }`}
                    >
                      <Icon className="w-5 h-5 shrink-0" />
                      <span className="flex-1">{item.label}</span>
                    </Link>
                  );
                })}
                <button
                  onClick={() => {
                    logout();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium text-foreground hover:bg-muted transition-all"
                >
                  <LogOut className="w-5 h-5 shrink-0" />
                  <span className="flex-1 text-left">Sign Out</span>
                </button>
              </div>
            </div>
          </div>
        )}

        <main className="flex-1">
          <div className="hidden lg:flex items-center justify-end px-6 py-4 border-b border-border bg-card/50 backdrop-blur-sm">
            <ThemeSwitch />
          </div>
          {children}
        </main>

        <div className="lg:hidden fixed bottom-0 inset-x-0 bg-card border-t border-border z-10">
          <div className="grid grid-cols-5 gap-1 p-2">
            {[
              { icon: LayoutDashboard, href: "/", label: "Home" },
              { icon: Sparkles, href: "/affirmations", label: "Daily" },
              { icon: Brain, href: "/meditation", label: "Meditate" },
              { icon: Heart, href: "/gratitude", label: "Gratitude" },
              { icon: User, href: "/profile", label: "Profile" }
            ].map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex flex-col items-center gap-1 py-2 px-1 rounded-lg transition-colors ${
                    active
                      ? "text-brand-primary bg-brand-primary/10"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-xs font-medium">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
