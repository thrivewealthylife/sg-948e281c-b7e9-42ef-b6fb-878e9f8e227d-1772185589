
import React, { createContext, useContext, useMemo } from "react";

type SupportedCurrency = "USD";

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
  const currency: SupportedCurrency = "USD";
  const supported: readonly SupportedCurrency[] = ["USD"] as const;

  const convert = (amountUsd: number) => {
    const val = Number.isFinite(amountUsd) ? amountUsd : 0;
    return val;
  };

  const format = (amountUsd: number) => {
    const val = convert(amountUsd);
    try {
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 2
      }).format(val);
    } catch {
      return "$" + val.toFixed(2);
    }
  };

  const value: CurrencyContextValue = useMemo(
    () => ({
      currency,
      setCurrency: () => {},
      country: null,
      rates: {},
      loading: false,
      convert,
      format,
      supported
    }),
    []
  );

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency(): CurrencyContextValue {
  const ctx = useContext(CurrencyContext);
  if (!ctx) {
    throw new Error("useCurrency must be used within CurrencyProvider");
  }
  return ctx;
}
  