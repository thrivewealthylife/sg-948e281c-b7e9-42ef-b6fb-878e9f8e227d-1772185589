import Link from "next/link";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { Button } from "@/components/ui/button";
import { ThemeSwitch } from "@/components/ThemeSwitch";
import { 
  Star, 
  User, 
  Settings, 
  LogOut, 
  Crown, 
  Home, 
  Calendar, 
  BookOpen,
  Menu,
  Heart,
  Wind,
  Eye,
  Smile,
  Image,
  ListChecks,
  BookText,
  Sparkles,
  Zap
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetTrigger, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useState } from "react";
import { useI18n } from "@/contexts/I18nContext";

export function Navigation() {
  const { user, profile, isAuthenticated, logout } = useUniversalAuth();
  const { t } = useI18n();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const exerciseLinks = [
    { 
      href: "/meditation", 
      label: t("exercises.meditation.title"),
      icon: Wind,
      description: t("exercises.meditation.description"),
      color: "text-blue-600 dark:text-blue-400"
    },
    { 
      href: "/affirmations", 
      label: t("exercises.affirmations.title"),
      icon: Sparkles,
      description: t("exercises.affirmations.description"),
      color: "text-purple-600 dark:text-purple-400"
    },
    { 
      href: "/visualization", 
      label: t("exercises.visualization.title"),
      icon: Eye,
      description: t("exercises.visualization.description"),
      color: "text-indigo-600 dark:text-indigo-400"
    },
    { 
      href: "/gratitude", 
      label: t("exercises.gratitude.title"),
      icon: Heart,
      description: t("exercises.gratitude.description"),
      color: "text-rose-600 dark:text-rose-400"
    },
    { 
      href: "/vision-board", 
      label: t("exercises.visionBoard.title"),
      icon: Image,
      description: t("exercises.visionBoard.description"),
      color: "text-amber-600 dark:text-amber-400"
    },
    { 
      href: "/habits", 
      label: t("exercises.habits.title"),
      icon: ListChecks,
      description: t("exercises.habits.description"),
      color: "text-green-600 dark:text-green-400"
    },
    { 
      href: "/journaling", 
      label: t("exercises.journaling.title"),
      icon: BookText,
      description: t("exercises.journaling.description"),
      color: "text-cyan-600 dark:text-cyan-400"
    },
    { 
      href: "/quick-reset", 
      label: t("exercises.quickReset.title"),
      icon: Zap,
      description: t("exercises.quickReset.description"),
      color: "text-orange-600 dark:text-orange-400"
    },
  ];

  const mainNavItems = [
    { href: "/", label: t("nav.home"), icon: Home },
    { href: "/pillars", label: t("nav.pillars"), icon: BookOpen },
    { href: "/today", label: t("nav.today"), icon: Calendar },
    { href: "/journaling", label: t("nav.journal"), icon: BookText },
  ];

  return (
    <header className="border-b border-border bg-card/80 backdrop-blur-xl sticky top-0 z-50">
      <div className="container mx-auto px-4 py-3 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center shadow-lg">
            <Star className="w-6 h-6 text-white" fill="white" />
          </div>
          <div className="hidden sm:block">
            <h1 className="text-xl font-bold bg-gradient-to-r from-brand-primary to-brand-secondary bg-clip-text text-transparent">
              {t("common.appName")}
            </h1>
            <p className="text-xs text-muted-foreground">{t("nav.tagline")}</p>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden lg:flex items-center gap-1">
          {mainNavItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href}>
                <Button variant="ghost" size="sm" className="gap-2">
                  <Icon className="w-4 h-4" />
                  {item.label}
                </Button>
              </Link>
            );
          })}
          
          {/* Journeys Link */}
          <Link href="/transformation-journeys">
            <Button variant="ghost" size="sm" className="gap-2">
              <Sparkles className="w-4 h-4" />
              {t("nav.journeys")}
            </Button>
          </Link>

          {/* Explore Link */}
          <Link href="/explore">
            <Button variant="ghost" size="sm" className="gap-2">
              <BookOpen className="w-4 h-4" />
              {t("nav.explore")}
            </Button>
          </Link>
        </nav>

        {/* Right Section */}
        <div className="flex items-center gap-2">
          <ThemeSwitch />
          
          {/* Mobile Menu */}
          <div className="lg:hidden">
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon">
                  <Menu className="w-5 h-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-80 overflow-y-auto">
                <SheetHeader>
                  <SheetTitle className="flex items-center gap-2">
                    <Star className="w-5 h-5 text-brand-primary" fill="currentColor" />
                    {t("nav.menu")}
                  </SheetTitle>
                </SheetHeader>
                
                <div className="mt-6 space-y-6">
                  {/* Main Navigation */}
                  <div className="space-y-2">
                    <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide px-2">
                      {t("nav.main")}
                    </h3>
                    <div className="space-y-1">
                      {mainNavItems.map((item) => {
                        const Icon = item.icon;
                        return (
                          <Link 
                            key={item.href} 
                            href={item.href}
                            onClick={() => setMobileMenuOpen(false)}
                          >
                            <Button 
                              variant="ghost" 
                              className="w-full justify-start gap-3 h-12"
                            >
                              <Icon className="w-5 h-5" />
                              <span className="font-medium">{item.label}</span>
                            </Button>
                          </Link>
                        );
                      })}
                      
                      {/* Journeys Link */}
                      <Link 
                        href="/transformation-journeys"
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        <Button 
                          variant="ghost" 
                          className="w-full justify-start gap-3 h-12"
                        >
                          <Sparkles className="w-5 h-5" />
                          <span className="font-medium">{t("nav.journeys")}</span>
                        </Button>
                      </Link>

                      {/* Explore Link */}
                      <Link 
                        href="/explore"
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        <Button 
                          variant="ghost" 
                          className="w-full justify-start gap-3 h-12"
                        >
                          <BookOpen className="w-5 h-5" />
                          <span className="font-medium">{t("nav.explore")}</span>
                        </Button>
                      </Link>
                    </div>
                  </div>

                  {/* Exercises Section */}
                  <div className="space-y-2">
                    <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide px-2 flex items-center gap-2">
                      <Sparkles className="w-4 h-4" />
                      {t("nav.dailyExercises")}
                    </h3>
                    <div className="space-y-1">
                      {exerciseLinks.map((item) => {
                        const Icon = item.icon;
                        return (
                          <Link 
                            key={item.href} 
                            href={item.href}
                            onClick={() => setMobileMenuOpen(false)}
                          >
                            <Button 
                              variant="ghost" 
                              className="w-full justify-start gap-3 h-auto py-3 px-3"
                            >
                              <Icon className={`w-5 h-5 shrink-0 ${item.color}`} />
                              <div className="flex-1 text-left min-w-0">
                                <p className="font-medium text-sm">{item.label}</p>
                                <p className="text-xs text-muted-foreground">{item.description}</p>
                              </div>
                            </Button>
                          </Link>
                        );
                      })}
                    </div>
                  </div>

                  {/* User Section */}
                  {isAuthenticated && user && profile && (
                    <div className="space-y-2 pt-4 border-t">
                      <div className="px-2 flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center text-white font-bold shadow-lg">
                          {profile?.full_name?.charAt(0).toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold truncate">{profile?.full_name}</p>
                          <Badge variant="outline" className="text-xs gap-1">
                            <Crown className="w-3 h-3" />
                            {(profile.role === "admin" || profile.role === "owner" || profile.role === "superadmin") 
                              ? t("user.adminAccess")
                              : t(`user.${profile.plan || 'free'}Plan`)}
                          </Badge>
                        </div>
                      </div>
                      <div className="space-y-1">
                        <Link href="/profile" onClick={() => setMobileMenuOpen(false)}>
                          <Button variant="ghost" className="w-full justify-start gap-3">
                            <User className="w-4 h-4" />
                            {t("user.profile")}
                          </Button>
                        </Link>
                        <Link href="/settings" onClick={() => setMobileMenuOpen(false)}>
                          <Button variant="ghost" className="w-full justify-start gap-3">
                            <Settings className="w-4 h-4" />
                            {t("user.settings")}
                          </Button>
                        </Link>
                        <Button 
                          variant="ghost" 
                          className="w-full justify-start gap-3 text-destructive"
                          onClick={() => {
                            setMobileMenuOpen(false);
                            logout();
                          }}
                        >
                          <LogOut className="w-4 h-4" />
                          {t("user.signOut")}
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </SheetContent>
            </Sheet>
          </div>
          
          {/* Desktop User Menu */}
          {isAuthenticated && user && profile ? (
            <div className="hidden lg:block">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <div className="flex items-center gap-3 cursor-pointer p-2 rounded-lg hover:bg-muted transition-colors">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center text-white font-bold shadow-lg">
                      {profile?.full_name?.charAt(0).toUpperCase()}
                    </div>
                    <div className="hidden xl:block">
                      <p className="text-sm font-bold text-foreground">{profile?.full_name}</p>
                      <Badge variant="outline" className="text-xs gap-1">
                        <Crown className="w-3 h-3" />
                        {(profile.role === "admin" || profile.role === "owner" || profile.role === "superadmin") 
                          ? t("user.adminAccess")
                          : t(`user.${profile.plan || 'free'}Plan`)}
                      </Badge>
                    </div>
                  </div>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium">{profile.full_name}</p>
                      <p className="text-xs text-muted-foreground">{user.email}</p>
                      <div className="mt-1">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-brand-primary/10 text-brand-primary capitalize">
                          {t(`user.${profile.plan || 'free'}Plan`)}
                        </span>
                      </div>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/profile" className="cursor-pointer">
                      <User className="w-4 h-4 mr-2" />
                      {t("user.profile")}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/settings" className="cursor-pointer">
                      <Settings className="w-4 h-4 mr-2" />
                      {t("user.settings")}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={logout} className="cursor-pointer text-destructive">
                    <LogOut className="w-4 h-4 mr-2" />
                    {t("user.signOut")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ) : (
            <div className="hidden lg:flex items-center gap-2">
              <Link href="/login">
                <Button variant="ghost" size="sm">
                  {t("common.signIn")}
                </Button>
              </Link>
              <Link href="/register">
                <Button size="sm" className="bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white">
                  {t("common.getStarted")}
                </Button>
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}