import { useEffect, useState } from "react";
import { Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { useI18n } from "@/contexts/I18nContext";

export function FloatingLanguageSwitcher() {
  const { language, setLanguage } = useI18n();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Don't render anything until client-side mount to prevent hydration mismatch
  if (!mounted) return null;

  const languageLabels = {
    en: "English",
    fr: "Français"
    // Temporarily hidden until translations are complete:
    // es: "Español",
    // ar: "العربية"
  };

  return (
    <div className="fixed bottom-5 right-4 z-50">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="shadow-md bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
            <Globe className="w-4 h-4 mr-2" />
            {languageLabels[language]}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-[140px]">
          <DropdownMenuItem onClick={() => setLanguage("en")}>English</DropdownMenuItem>
          <DropdownMenuItem onClick={() => setLanguage("fr")}>Français</DropdownMenuItem>
          {/* Temporarily hidden until translations are complete:
          <DropdownMenuItem onClick={() => setLanguage("es")}>Español</DropdownMenuItem>
          <DropdownMenuItem onClick={() => setLanguage("ar")}>العربية</DropdownMenuItem>
          */}
        </DropdownMenuContent>
      </DropdownMenu>
      <div className="mt-1 text-[10px] text-muted-foreground text-right select-none">
        EN • FR
      </div>
    </div>
  );
}