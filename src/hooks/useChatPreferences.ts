import { useEffect, useMemo, useState } from "react";

export interface ChatPreferences {
  coachGender: "male" | "female";
  voicePersonaId: string; // NEW: Store selected voice persona ID
  streamingEnabled: boolean;
  handsFreeListening: boolean;
  tapSuggestions: boolean;
  toolbarEnabled: boolean;
}

const DEFAULT_PREFERENCES: ChatPreferences = {
  coachGender: "female",
  voicePersonaId: "", // Will be set from database default
  streamingEnabled: true,
  handsFreeListening: false,
  tapSuggestions: true,
  toolbarEnabled: false,
};

export function useChatPreferences() {
  const [prefs, setPrefs] = useState<ChatPreferences>(() => {
    if (typeof window === "undefined") return DEFAULT_PREFERENCES;
    
    const stored = localStorage.getItem("chat_preferences");
    if (stored) {
      try {
        return { ...DEFAULT_PREFERENCES, ...JSON.parse(stored) };
      } catch {
        return DEFAULT_PREFERENCES;
      }
    }
    return DEFAULT_PREFERENCES;
  });

  useEffect(() => {
    localStorage.setItem("chat_preferences", JSON.stringify(prefs));
  }, [prefs]);

  const setCoachGender = (gender: "male" | "female") => {
    setPrefs((prev) => ({ ...prev, coachGender: gender }));
  };

  const setVoicePersona = (personaId: string) => {
    setPrefs((prev) => ({ ...prev, voicePersonaId: personaId }));
  };

  const setStreamingEnabled = (enabled: boolean) => {
    setPrefs((prev) => ({ ...prev, streamingEnabled: enabled }));
  };

  const setHandsFreeListening = (enabled: boolean) => {
    setPrefs((prev) => ({ ...prev, handsFreeListening: enabled }));
  };

  const setTapSuggestions = (enabled: boolean) => {
    setPrefs((prev) => ({ ...prev, tapSuggestions: enabled }));
  };

  const setToolbarEnabled = (enabled: boolean) => {
    setPrefs((prev) => ({ ...prev, toolbarEnabled: enabled }));
  };

  const reset = () => {
    setPrefs(DEFAULT_PREFERENCES);
  };

  return {
    prefs,
    setCoachGender,
    setVoicePersona,
    setStreamingEnabled,
    setHandsFreeListening,
    setTapSuggestions,
    setToolbarEnabled,
    reset,
  };
}
