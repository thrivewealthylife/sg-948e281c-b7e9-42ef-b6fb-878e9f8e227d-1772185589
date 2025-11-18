import { useEffect, useMemo, useState } from "react";

export interface ChatPreferences {
  model: string;
  customModelId?: string;
  systemPrompt: string;
  temperature: number;
  maxTokens: number;
  streamingEnabled: boolean;
}

const STORAGE_KEYS = {
  model: "twl-ai-model",
  customModelId: "twl-ai-custom-model-id",
  systemPrompt: "twl-custom-system-prompt",
  temperature: "twl-ai-temperature",
  maxTokens: "twl-ai-max-tokens",
  streaming: "twl-ai-streaming",
};

function readString(key: string, fallback: string): string {
  if (typeof window === "undefined") return fallback;
  try {
    const v = window.localStorage.getItem(key);
    return v !== null ? v : fallback;
  } catch {
    return fallback;
  }
}

function readNumber(key: string, fallback: number): number {
  if (typeof window === "undefined") return fallback;
  try {
    const v = window.localStorage.getItem(key);
    if (v === null) return fallback;
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  } catch {
    return fallback;
  }
}

function readBoolean(key: string, fallback: boolean): boolean {
  if (typeof window === "undefined") return fallback;
  try {
    const v = window.localStorage.getItem(key);
    if (v === null) return fallback;
    return v !== "false";
  } catch {
    return fallback;
  }
}

export function useChatPreferences() {
  const [prefs, setPrefsState] = useState({
    model: (localStorage.getItem("twl-ai-model") || "gpt-4o") as string,
    customModelId: (localStorage.getItem("twl-ai-custom-model-id") || "") as string,
    systemPrompt: (localStorage.getItem("twl-custom-system-prompt") || "") as string,
    temperature: parseFloat(localStorage.getItem("twl-ai-temperature") || "0.7"),
    maxTokens: parseInt(localStorage.getItem("twl-ai-max-tokens") || "2000"),
    streamingEnabled: localStorage.getItem("twl-ai-streaming-enabled") !== "false"
  });

  const [model, setModelState] = useState<string>(() => readString(STORAGE_KEYS.model, "gpt-4o"));
  const [customModelId, setCustomModelIdState] = useState<string>(() => readString(STORAGE_KEYS.customModelId, ""));
  const [systemPrompt, setSystemPromptState] = useState<string>(() => readString(STORAGE_KEYS.systemPrompt, ""));
  const [temperature, setTemperatureState] = useState<number>(() => readNumber(STORAGE_KEYS.temperature, 0.7));
  const [maxTokens, setMaxTokensState] = useState<number>(() => readNumber(STORAGE_KEYS.maxTokens, 1000));
  const [streamingEnabled, setStreamingEnabledState] = useState<boolean>(() => readBoolean(STORAGE_KEYS.streaming, true));

  useEffect(() => { try { localStorage.setItem(STORAGE_KEYS.model, model); } catch {} }, [model]);
  useEffect(() => { try { localStorage.setItem(STORAGE_KEYS.customModelId, customModelId); } catch {} }, [customModelId]);
  useEffect(() => { try { localStorage.setItem(STORAGE_KEYS.systemPrompt, systemPrompt); } catch {} }, [systemPrompt]);
  useEffect(() => { try { localStorage.setItem(STORAGE_KEYS.temperature, String(temperature)); } catch {} }, [temperature]);
  useEffect(() => { try { localStorage.setItem(STORAGE_KEYS.maxTokens, String(maxTokens)); } catch {} }, [maxTokens]);
  useEffect(() => { try { localStorage.setItem(STORAGE_KEYS.streaming, String(streamingEnabled)); } catch {} }, [streamingEnabled]);

  const setModel = (v: string) => setModelState(v);
  const setCustomModelId = (v: string) => setCustomModelIdState(v);
  const setSystemPrompt = (v: string) => setSystemPromptState(v);
  const setTemperature = (v: number) => setTemperatureState(v);
  const setMaxTokens = (v: number) => setMaxTokensState(v);
  const setStreamingEnabled = (v: boolean) => setStreamingEnabledState(v);

  const reset = () => {
    setModelState("gpt-4o");
    setCustomModelIdState("");
    setSystemPromptState("");
    setTemperatureState(0.7);
    setMaxTokensState(1000);
    setStreamingEnabledState(true);
  };

  return { prefs, setModel, setCustomModelId, setSystemPrompt, setTemperature, setMaxTokens, setStreamingEnabled, reset };
}