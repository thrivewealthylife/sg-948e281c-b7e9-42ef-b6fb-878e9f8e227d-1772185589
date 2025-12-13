import { useEffect, useMemo, useState } from "react";

export interface ChatPreferences {
  coachGender: "male" | "female";
  voiceId: string; // Voice ID from voice_profiles (ElevenLabs ID)
  streamingEnabled: boolean;
  handsFreeListening: boolean;
  tapSuggestions: boolean;
  toolbarEnabled: boolean;
}

const DEFAULT_PREFERENCES: ChatPreferences = {
  coachGender: "female",
  voiceId: "", // Will be set from database default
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
        const parsed = JSON.parse(stored);
        // Migrate old voicePersonaId to voiceId
        if (parsed.voicePersonaId && !parsed.voiceId) {
          parsed.voiceId = parsed.voicePersonaId;
          delete parsed.voicePersonaId;
        }
        return { ...DEFAULT_PREFERENCES, ...parsed };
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

  const setVoiceId = (voiceId: string) => {
    setPrefs((prev) => ({ ...prev, voiceId }));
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
    setVoiceId,
    setStreamingEnabled,
    setHandsFreeListening,
    setTapSuggestions,
    setToolbarEnabled,
    reset,
  };
}
