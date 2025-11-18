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
  const { lang, setLang } = useI18n();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <div className="fixed bottom-5 right-4 z-50">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="shadow-md bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
            <Globe className="w-4 h-4 mr-2" />
            {lang === "en" && "English"}
            {lang === "fr" && "Français"}
            {lang === "es" && "Español"}
            {lang === "ar" && "العربية"}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-[140px]">
          <DropdownMenuItem onClick={() => setLang("en")}>English</DropdownMenuItem>
          <DropdownMenuItem onClick={() => setLang("fr")}>Français</DropdownMenuItem>
          <DropdownMenuItem onClick={() => setLang("es")}>Español</DropdownMenuItem>
          <DropdownMenuItem onClick={() => setLang("ar")}>العربية</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <div className="mt-1 text-[10px] text-muted-foreground text-right select-none">
        EN • FR • ES • AR
      </div>
    </div>
  );
}