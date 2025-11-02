
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ThemeSwitch } from "@/components/ThemeSwitch";
import { Home, User, Settings, Star } from "lucide-react";

interface NavigationProps {
  title?: string;
  icon?: React.ReactNode;
  showHome?: boolean;
}

export function Navigation({ title, icon, showHome = true }: NavigationProps) {
  return (
    <header className="border-b border-white/20 bg-white/50 dark:bg-slate-900/50 backdrop-blur-xl sticky top-0 z-50">
      <div className="container mx-auto px-4 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          {showHome && (
            <Link href="/">
              <Button variant="ghost" size="icon">
                <Home className="w-5 h-5" />
              </Button>
            </Link>
          )}
          <div className="flex items-center gap-2">
            {icon ? (
              icon
            ) : (
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-lg">
                <Star className="w-5 h-5 text-white" fill="white" />
              </div>
            )}
            <div>
              <h1 className="text-lg font-bold text-slate-900 dark:text-white">
                {title || "Thrive Wealthy Life"}
              </h1>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <ThemeSwitch />
          <Link href="/profile">
            <Button variant="ghost" size="icon">
              <User className="w-5 h-5" />
            </Button>
          </Link>
          <Link href="/settings">
            <Button variant="ghost" size="icon">
              <Settings className="w-5 h-5" />
            </Button>
          </Link>
        </div>
      </div>
    </header>
  );
}
