import { useEffect, useMemo, useState } from "react";

export interface ChatPreferences {
  model: string;
  customModelId?: string;
  systemPrompt: string;
  temperature: number;
  maxTokens: number;
  streamingEnabled: boolean;
  handsFreeListening: boolean;
  tapSuggestions?: boolean;
  toolbarEnabled?: boolean;
}

const STORAGE_KEYS = {
  model: "twl-ai-model",
  customModelId: "twl-ai-custom-model-id",
  systemPrompt: "twl-custom-system-prompt",
  temperature: "twl-ai-temperature",
  maxTokens: "twl-ai-max-tokens",
  streaming: "twl-ai-streaming",
  handsFree: "twl-ai-handsfree",
  tapSuggestions: "twl-ai-tap-suggestions",
  toolbarEnabled: "twl-ai-toolbar"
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
  const [model, setModelState] = useState<string>(() => readString(STORAGE_KEYS.model, "gpt-5-mini"));
  const [customModelId, setCustomModelIdState] = useState<string>(() => readString(STORAGE_KEYS.customModelId, ""));
  const [systemPrompt, setSystemPromptState] = useState<string>(() => readString(STORAGE_KEYS.systemPrompt, ""));
  const [temperature, setTemperatureState] = useState<number>(() => readNumber(STORAGE_KEYS.temperature, 0.7));
  const [maxTokens, setMaxTokensState] = useState<number>(() => readNumber(STORAGE_KEYS.maxTokens, 2000));
  const [streamingEnabled, setStreamingEnabledState] = useState<boolean>(() => readBoolean(STORAGE_KEYS.streaming, true));
  const [handsFreeListening, setHandsFreeListeningState] = useState<boolean>(() => readBoolean(STORAGE_KEYS.handsFree, false));
  const [tapSuggestions, setTapSuggestionsState] = useState<boolean>(() => readBoolean(STORAGE_KEYS.tapSuggestions, true));
  const [toolbarEnabled, setToolbarEnabledState] = useState<boolean>(() => readBoolean(STORAGE_KEYS.toolbarEnabled, true));

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.model, model);
    } catch {}
  }, [model]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.customModelId, customModelId);
    } catch {}
  }, [customModelId]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.systemPrompt, systemPrompt);
    } catch {}
  }, [systemPrompt]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.temperature, String(temperature));
    } catch {}
  }, [temperature]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.maxTokens, String(maxTokens));
    } catch {}
  }, [maxTokens]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.streaming, String(streamingEnabled));
    } catch {}
  }, [streamingEnabled]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.handsFree, String(handsFreeListening));
    } catch {}
  }, [handsFreeListening]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.tapSuggestions, String(tapSuggestions));
    } catch {}
  }, [tapSuggestions]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.toolbarEnabled, String(toolbarEnabled));
    } catch {}
  }, [toolbarEnabled]);

  const prefs: ChatPreferences = useMemo(
    () => ({
      model,
      customModelId,
      systemPrompt,
      temperature,
      maxTokens,
      streamingEnabled,
      handsFreeListening,
      tapSuggestions,
      toolbarEnabled
    }),
    [model, customModelId, systemPrompt, temperature, maxTokens, streamingEnabled, handsFreeListening, tapSuggestions, toolbarEnabled]
  );

  const setModel = (v: string) => setModelState(v);
  const setCustomModelId = (v: string) => setCustomModelIdState(v);
  const setSystemPrompt = (v: string) => setSystemPromptState(v);
  const setTemperature = (v: number) => setTemperatureState(v);
  const setMaxTokens = (v: number) => setMaxTokensState(v);
  const setStreamingEnabled = (v: boolean) => setStreamingEnabledState(v);
  const setHandsFreeListening = (v: boolean) => setHandsFreeListeningState(v);
  const setTapSuggestions = (v: boolean) => setTapSuggestionsState(v);
  const setToolbarEnabled = (v: boolean) => setToolbarEnabledState(v);

  const reset = () => {
    setModelState("gpt-5-mini");
    setCustomModelIdState("");
    setSystemPromptState("");
    setTemperatureState(0.7);
    setMaxTokensState(2000);
    setStreamingEnabledState(true);
    setHandsFreeListeningState(false);
    setTapSuggestionsState(true);
    setToolbarEnabledState(true);
  };

  return { prefs, setModel, setCustomModelId, setSystemPrompt, setTemperature, setMaxTokens, setStreamingEnabled, setHandsFreeListening, reset, setTapSuggestions, setToolbarEnabled };
}
