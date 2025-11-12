import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { detectCountry, fetchUsdRates, getCurrencyForCountry, convertFromUsd, formatCurrency, SUPPORTED_CURRENCIES, type SupportedCurrency } from "@/services/currencyService";
import { useAuth } from "@/contexts/AuthContext";

interface CurrencyContextValue {
  currency: SupportedCurrency;
  setCurrency: (c: SupportedCurrency) => void;
  country: string | null;
  rates: Record<string, number>;
  loading: boolean;
  convert: (amountUsd: number) => number;
  format: (amountUsd: number) => string;
  supported: readonly SupportedCurrency[];
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [currency, setCurrencyState] = useState<SupportedCurrency>("USD");
  const [country, setCountry] = useState<string | null>(null);
  const [rates, setRates] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const { profile } = useAuth();

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const saved = localStorage.getItem("currency.selected.v1") as SupportedCurrency | null;
        if (saved && (SUPPORTED_CURRENCIES as readonly string[]).includes(saved)) {
          setCurrencyState(saved as SupportedCurrency);
        }

        let profileCountry: string | null = null;
        try {
          const topCountry = ((profile as any)?.country ?? (profile as any)?.country_code) ?? null;
          const md = (profile as any)?.metadata ?? {};
          const mdCountry =
            md?.country ??
            md?.country_code ??
            md?.location?.country ??
            md?.address?.country ??
            md?.profile?.country ??
            null;
          profileCountry = (topCountry || mdCountry) ? String(topCountry || mdCountry) : null;
        } catch {
          /* ignore */
        }

        const cc = profileCountry || (await detectCountry());
        if (mounted) {
          setCountry(cc);
          if (!saved) {
            const detectedCurrency = getCurrencyForCountry(cc);
            setCurrencyState(detectedCurrency);
            try {
              localStorage.setItem("currency.selected.v1", detectedCurrency);
            } catch {}
          }
        }

        const fetchedRates = await fetchUsdRates();
        if (mounted) setRates(fetchedRates);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [profile]);

  const setCurrency = (c: SupportedCurrency) => {
    setCurrencyState(c);
    try {
      localStorage.setItem("currency.selected.v1", c);
    } catch {}
  };

  const convert = (amountUsd: number) => convertFromUsd(amountUsd, currency, rates);
  const format = (amountUsd: number) => {
    const val = convert(amountUsd);
    return formatCurrency(val, currency);
  };

  const value = useMemo<CurrencyContextValue>(() => ({
    currency,
    setCurrency,
    country,
    rates,
    loading,
    convert,
    format,
    supported: SUPPORTED_CURRENCIES
  }), [currency, country, rates, loading]);

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency(): CurrencyContextValue {
  const ctx = useContext(CurrencyContext);
  if (!ctx) {
    throw new Error("useCurrency must be used within CurrencyProvider");
  }
  return ctx;
}
