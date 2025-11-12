// No Supabase usage required in currency utilities

export type RatesMap = Record<string, number>;

const RATES_CACHE_KEY = "currency.rates.usd.v1";
const RATES_CACHE_TS_KEY = "currency.rates.usd.v1.ts";
const COUNTRY_CACHE_KEY = "currency.detect.country.v1";
const COUNTRY_CACHE_TS_KEY = "currency.detect.country.v1.ts";
const RATES_TTL_MS = 12 * 60 * 60 * 1000;
const COUNTRY_TTL_MS = 3 * 24 * 60 * 60 * 1000;

export const SUPPORTED_CURRENCIES = [
  "USD","EUR","GBP","CAD","AUD","INR","JPY","AED","SAR","ZAR",
  "BRL","MXN","TRY","EGP","ILS","CNY","HKD","SGD","NZD","CHF",
  "SEK","NOK","DKK","PLN","CZK","HUF","RON","BGN","MAD","KES","NGN"
] as const;
export type SupportedCurrency = typeof SUPPORTED_CURRENCIES[number];

export const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: "$", EUR: "€", GBP: "£", CAD: "$", AUD: "$", INR: "₹", JPY: "¥",
  AED: "د.إ", SAR: "﷼", ZAR: "R", BRL: "R$", MXN: "$", TRY: "₺", EGP: "£",
  ILS: "₪", CNY: "¥", HKD: "$", SGD: "$", NZD: "$", CHF: "CHF", SEK: "kr",
  NOK: "kr", DKK: "kr", PLN: "zł", CZK: "Kč", HUF: "Ft", RON: "lei",
  BGN: "лв", MAD: "د.م.", KES: "KSh", NGN: "₦"
};

const COUNTRY_TO_CURRENCY: Record<string, SupportedCurrency> = {
  US: "USD", CA: "CAD", AU: "AUD", GB: "GBP", IE: "EUR", FR: "EUR",
  DE: "EUR", ES: "EUR", IT: "EUR", NL: "EUR", BE: "EUR", PT: "EUR",
  AT: "EUR", FI: "EUR", EE: "EUR", LV: "EUR", LT: "EUR", LU: "EUR",
  MT: "EUR", SI: "EUR", SK: "EUR", CY: "EUR", GR: "EUR", HR: "EUR",
  SE: "SEK", NO: "NOK", DK: "DKK", PL: "PLN", CZ: "CZK", HU: "HUF",
  RO: "RON", BG: "BGN", CH: "CHF", JP: "JPY", IN: "INR", AE: "AED",
  SA: "SAR", ZA: "ZAR", BR: "BRL", MX: "MXN", TR: "TRY", EG: "EGP",
  IL: "ILS", CN: "CNY", HK: "HKD", SG: "SGD", NZ: "NZD", MA: "MAD",
  KE: "KES", NG: "NGN"
};

export function getCurrencyForCountry(countryCode: string | null | undefined): SupportedCurrency {
  const cc = (countryCode || "").toUpperCase();
  return COUNTRY_TO_CURRENCY[cc] ?? "USD";
}

export function getCurrencySymbol(code: string): string {
  return CURRENCY_SYMBOLS[code] ?? code;
}

export async function fetchUsdRates(force = false): Promise<RatesMap> {
  try {
    const now = Date.now();
    const cached = localStorage.getItem(RATES_CACHE_KEY);
    const tsRaw = localStorage.getItem(RATES_CACHE_TS_KEY);
    const ts = tsRaw ? parseInt(tsRaw, 10) : 0;

    if (!force && cached && ts && now - ts < RATES_TTL_MS) {
      return JSON.parse(cached) as RatesMap;
    }

    const res = await fetch("https://open.er-api.com/v6/latest/USD");
    if (!res.ok) throw new Error("Failed to fetch exchange rates");
    const json = await res.json() as { result: string; rates?: RatesMap };
    const rates = json?.rates || {};
    if (Object.keys(rates).length === 0) throw new Error("Empty rates");

    localStorage.setItem(RATES_CACHE_KEY, JSON.stringify(rates));
    localStorage.setItem(RATES_CACHE_TS_KEY, String(now));
    return rates;
  } catch {
    const fallback = localStorage.getItem(RATES_CACHE_KEY);
    return fallback ? (JSON.parse(fallback) as RatesMap) : {};
  }
}

async function reverseGeocode(latitude: number, longitude: number): Promise<string | null> {
  try {
    const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(latitude)}&longitude=${encodeURIComponent(longitude)}&localityLanguage=en`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("Reverse geocode failed");
    const data = await res.json() as { countryCode?: string };
    return (data.countryCode || null) as string | null;
  } catch {
    return null;
  }
}

function parseCountryFromLanguage(): string | null {
  try {
    const lang = (navigator.languages && navigator.languages[0]) || navigator.language || "";
    const match = lang.match(/-([A-Z]{2})$/i);
    return match ? match[1].toUpperCase() : null;
  } catch {
    return null;
  }
}

export async function detectCountry(opts?: { force?: boolean }): Promise<string | null> {
  const now = Date.now();
  const tsRaw = localStorage.getItem(COUNTRY_CACHE_TS_KEY);
  const ts = tsRaw ? parseInt(tsRaw, 10) : 0;

  if (!opts?.force) {
    const cached = localStorage.getItem(COUNTRY_CACHE_KEY);
    if (cached && ts && now - ts < COUNTRY_TTL_MS) {
      return cached;
    }
  }

  const detected = await new Promise<string | null>((resolve) => {
    if (!("geolocation" in navigator)) {
      resolve(null);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        const cc = await reverseGeocode(latitude, longitude);
        resolve(cc);
      },
      () => resolve(null),
      { timeout: 6000, maximumAge: 60_000 }
    );
  });

  const finalCountry = detected || parseCountryFromLanguage();
  if (finalCountry) {
    localStorage.setItem(COUNTRY_CACHE_KEY, finalCountry);
    localStorage.setItem(COUNTRY_CACHE_TS_KEY, String(now));
  }
  return finalCountry;
}

export function convertFromUsd(amountUsd: number, targetCurrency: string, rates: RatesMap): number {
  if (!amountUsd || !Number.isFinite(amountUsd)) return 0;
  if (targetCurrency.toUpperCase() === "USD") return amountUsd;
  const rate = rates[targetCurrency.toUpperCase()];
  if (!rate || !Number.isFinite(rate)) return amountUsd;
  return amountUsd * rate;
}

export function formatCurrency(amount: number, currency: string, locale?: string): string {
  try {
    return new Intl.NumberFormat(locale || undefined, { style: "currency", currency, maximumFractionDigits: 2 }).format(amount);
  } catch {
    const symbol = getCurrencySymbol(currency);
    return `${symbol}${amount.toFixed(2)}`;
  }
}
