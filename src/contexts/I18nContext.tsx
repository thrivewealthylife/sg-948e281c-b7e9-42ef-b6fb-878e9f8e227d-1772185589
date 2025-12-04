import { createContext, useCallback, useContext, useEffect, useMemo, useState, ReactNode } from "react";
import en from "@/locales/en/common.json";
import fr from "@/locales/fr/common.json";
import es from "@/locales/es/common.json";
import ar from "@/locales/ar/common.json";

type Language = "en" | "fr" | "es" | "ar";
type Direction = "ltr" | "rtl";

const dictionaries: Record&lt;Language, Record&lt;string, any&gt;&gt; = {
  en,
  fr,
  es,
  ar
};

function getNested(obj: Record&lt;string, any&gt;, path: string): string | undefined {
  return path.split(".").reduce&lt;any&gt;((acc, key) => {
    if (acc && typeof acc === "object" && key in acc) return acc[key];
    return undefined;
  }, obj);
}

// Updated interface for clarity
interface I18nContextValue {
  language: Language;
  dir: Direction;
  changeLanguage: (lang: Language) => void;
  t: (key: string, fallback?: string) => string;
}

const I18nContext = createContext&lt;I18nContextValue | undefined&gt;(undefined);

interface I18nProviderProps {
  children: ReactNode;
  defaultLang?: Language;
}

export function I18nProvider({ children, defaultLang = "en" }: I18nProviderProps) {
  const [lang, setLangState] = useState&lt;Language&gt;(defaultLang);
  const dir: Direction = lang === "ar" ? "rtl" : "ltr";

  useEffect(() => {
    if (typeof window === "undefined") return;
    const stored = window.localStorage.getItem("app_lang") as Language | null;
    if (stored && ["en", "fr", "es", "ar"].includes(stored)) {
      setLangState(stored);
    }
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
  }, [lang, dir]);

  // Renamed for clarity
  const changeLanguage = useCallback((newLang: Language) => {
    setLangState(newLang);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("app_lang", newLang);
    }
  }, []);

  const t = useCallback(
    (key: string, fallback?: string) => {
      const dict = dictionaries[lang] || dictionaries.en;
      const val = getNested(dict, key);
      return typeof val === "string" ? val : fallback ?? key;
    },
    [lang]
  );

  // Updated value to match new interface
  const value: I18nContextValue = useMemo(
    () => ({ language: lang, dir, changeLanguage, t }),
    [lang, dir, changeLanguage, t]
  );

  return &lt;I18nContext.Provider value={value}&gt;{children}&lt;/I18nContext.Provider&gt;;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error("useI18n must be used within I18nProvider");
  }
  return ctx;
}
