
    import { useEffect, useMemo, useState } from "react";

    export interface ChatPreferences {
      model: string;
      customModelId: string;
      systemPrompt: string;
      temperature: number;
      maxTokens: number;
      streamingEnabled: boolean;
    }

    const STORAGE_KEY = "twl-ai-chat-prefs-v1";

    const defaultPrefs: ChatPreferences = {
      model: "gpt-4-turbo-preview",
      customModelId: "",
      systemPrompt: "",
      temperature: 0.7,
      maxTokens: 1000,
      streamingEnabled: false,
    };

    export function useChatPreferences() {
      const [prefs, setPrefs] = useState<ChatPreferences>(defaultPrefs);
      const [loaded, setLoaded] = useState(false);

      useEffect(() => {
        try {
          const raw = typeof window !== "undefined" ? window.localStorage.getItem(STORAGE_KEY) : null;
          if (raw) {
            const parsed = JSON.parse(raw) as Partial<ChatPreferences>;
            setPrefs({ ...defaultPrefs, ...parsed });
          } else {
            setPrefs(defaultPrefs);
          }
        } catch {
          setPrefs(defaultPrefs);
        } finally {
          setLoaded(true);
        }
      }, []);

      useEffect(() => {
        if (!loaded) return;
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
        } catch {}
      }, [prefs, loaded]);

      const actions = useMemo(() => {
        return {
          setModel: (model: string) => setPrefs((p) => ({ ...p, model })),
          setCustomModelId: (v: string) => setPrefs((p) => ({ ...p, customModelId: v })),
          setSystemPrompt: (v: string) => setPrefs((p) => ({ ...p, systemPrompt: v })),
          setTemperature: (v: number) => setPrefs((p) => ({ ...p, temperature: v })),
          setMaxTokens: (v: number) => setPrefs((p) => ({ ...p, maxTokens: v })),
          setStreamingEnabled: (v: boolean) => setPrefs((p) => ({ ...p, streamingEnabled: v })),
          reset: () => setPrefs(defaultPrefs),
        };
      }, []);

      return { prefs, setPrefs, ...actions, loaded };
    }
  