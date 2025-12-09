import { useEffect, useMemo, useState } from "react";

export interface ChatPreferences {
  coachGender: "male" | "female";
  streamingEnabled: boolean;
  handsFreeListening: boolean;
  tapSuggestions?: boolean;
  toolbarEnabled?: boolean;
}

const STORAGE_KEYS = {
  coachGender: "twl-coach-gender",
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
  const [coachGender, setCoachGenderState] = useState<"male" | "female">(() => 
    readString(STORAGE_KEYS.coachGender, "female") as "male" | "female"
  );
  const [streamingEnabled, setStreamingEnabledState] = useState<boolean>(() => 
    readBoolean(STORAGE_KEYS.streaming, true)
  );
  const [handsFreeListening, setHandsFreeListeningState] = useState<boolean>(() => 
    readBoolean(STORAGE_KEYS.handsFree, false)
  );
  const [tapSuggestions, setTapSuggestionsState] = useState<boolean>(() => 
    readBoolean(STORAGE_KEYS.tapSuggestions, true)
  );
  const [toolbarEnabled, setToolbarEnabledState] = useState<boolean>(() => 
    readBoolean(STORAGE_KEYS.toolbarEnabled, true)
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.coachGender, coachGender);
    } catch {}
  }, [coachGender]);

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
      coachGender,
      streamingEnabled,
      handsFreeListening,
      tapSuggestions,
      toolbarEnabled
    }),
    [coachGender, streamingEnabled, handsFreeListening, tapSuggestions, toolbarEnabled]
  );

  const setCoachGender = (v: "male" | "female") => setCoachGenderState(v);
  const setStreamingEnabled = (v: boolean) => setStreamingEnabledState(v);
  const setHandsFreeListening = (v: boolean) => setHandsFreeListeningState(v);
  const setTapSuggestions = (v: boolean) => setTapSuggestionsState(v);
  const setToolbarEnabled = (v: boolean) => setToolbarEnabledState(v);

  const reset = () => {
    setCoachGenderState("female");
    setStreamingEnabledState(true);
    setHandsFreeListeningState(false);
    setTapSuggestionsState(true);
    setToolbarEnabledState(true);
  };

  return { 
    prefs, 
    setCoachGender, 
    setStreamingEnabled, 
    setHandsFreeListening, 
    setTapSuggestions, 
    setToolbarEnabled, 
    reset 
  };
}
