import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Mic, MicOff, ArrowUp, Loader2, Sparkles, Moon, Heart, Eye } from "lucide-react";
import { VoiceVisualizer } from "@/components/chat/VoiceVisualizer";
import { useEffect, useRef } from "react";

interface ChatComposerProps {
  input: string;
  setInput: (v: string) => void;
  onSend: () => void;
  isLoading: boolean;
  listening: boolean;
  toggleListening: () => void;
  ttsEnabled: boolean;
  setTtsEnabled: (v: boolean) => void;
  onQuickExercise?: (prompt: string) => void;
  compact?: boolean;
  micLevel?: number;
}

export function ChatComposer({
  input,
  setInput,
  onSend,
  isLoading,
  listening,
  toggleListening,
  ttsEnabled,
  setTtsEnabled,
  onQuickExercise,
  compact = false,
  micLevel = 0,
}: ChatComposerProps) {
  const ttsPlayingRef = useRef(false);
  const shouldResumeListeningRef = useRef(false);

  // Monitor TTS playback state to prevent voice loop
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleTTSStart = () => {
      ttsPlayingRef.current = true;
      // If currently listening, stop and remember to resume after TTS
      if (listening) {
        shouldResumeListeningRef.current = true;
        toggleListening(); // Stop listening while AI is speaking
      }
    };

    const handleTTSEnd = () => {
      ttsPlayingRef.current = false;
      // Resume listening after TTS finishes if voice chat is enabled
      if (shouldResumeListeningRef.current && ttsEnabled) {
        shouldResumeListeningRef.current = false;
        toggleListening(); // Resume listening after AI finishes speaking
      }
    };

    // Listen for TTS events (these should be dispatched by your TTS service)
    window.addEventListener("tts:start", handleTTSStart);
    window.addEventListener("tts:end", handleTTSEnd);

    return () => {
      window.removeEventListener("tts:start", handleTTSStart);
      window.removeEventListener("tts:end", handleTTSEnd);
    };
  }, [listening, ttsEnabled, toggleListening]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !isLoading) {
      e.preventDefault();
      onSend();
    }
  };

  const handleVoiceChatToggle = () => {
    const newListeningState = !listening;
    
    // Don't allow enabling listening while TTS is playing
    if (newListeningState && ttsPlayingRef.current) {
      return; // Prevent turning on mic while AI is speaking
    }
    
    toggleListening();
    setTtsEnabled(newListeningState);
    
    // Reset resume flag when manually toggling
    if (!newListeningState) {
      shouldResumeListeningRef.current = false;
    }
  };

  return (
    <div
      className="p-4 bg-background space-y-3"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="max-w-4xl mx-auto space-y-3">
        {/* Row 1: Text input + Send button */}
        <div className="flex gap-3 items-end">
          <div className="flex-1 relative">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                listening
                  ? "Listening… speak now"
                  : isLoading
                    ? "Waiting for response..."
                    : "Ask me anything about your Thrive Wealthy Life journey..."
              }
              className="min-h-[52px] max-h-40 resize-none bg-muted/50 border-muted rounded-2xl text-base leading-relaxed overflow-y-auto px-4 py-3 pr-14"
              disabled={isLoading}
            />
          </div>

          <Button
            onClick={onSend}
            disabled={!input.trim() || isLoading}
            size="icon"
            className="flex-shrink-0 h-12 w-12 rounded-full bg-gradient-to-r from-emerald-600 to-blue-600 hover:opacity-90 text-white disabled:opacity-50 shadow-lg"
            aria-label="Send message"
          >
            {isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <ArrowUp className="w-5 h-5" />
            )}
          </Button>
        </div>

        {/* Row 2: Exercise buttons (left) + Voice chat button (right) - with more top spacing */}
        <div className="flex items-center justify-between gap-3 mt-6">
          {/* Left side: Four exercise icon buttons with labels */}
          <div className="flex items-center gap-2">
            {onQuickExercise && (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  className="h-auto flex flex-col items-center gap-1 px-2 py-2 rounded-xl hover:bg-emerald-50 dark:hover:bg-emerald-950/30 transition-colors"
                  onClick={() =>
                    onQuickExercise(
                      "Share a powerful affirmation for my Thrive Wealthy Life journey and how to embody it today."
                    )
                  }
                  title="Affirmation"
                  aria-label="Get affirmation exercise"
                >
                  <Sparkles className="w-5 h-5 text-emerald-500" />
                  <span className="text-[10px] font-medium text-muted-foreground">Affirm</span>
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  className="h-auto flex flex-col items-center gap-1 px-2 py-2 rounded-xl hover:bg-blue-50 dark:hover:bg-blue-950/30 transition-colors"
                  onClick={() =>
                    onQuickExercise(
                      "Guide me through a short grounding meditation to align my mind with abundance."
                    )
                  }
                  title="Meditation"
                  aria-label="Get meditation exercise"
                >
                  <Moon className="w-5 h-5 text-blue-500" />
                  <span className="text-[10px] font-medium text-muted-foreground">Meditate</span>
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  className="h-auto flex flex-col items-center gap-1 px-2 py-2 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                  onClick={() =>
                    onQuickExercise(
                      "Lead a 2-minute gratitude practice to amplify my Thrive Wealthy Life energy."
                    )
                  }
                  title="Gratitude"
                  aria-label="Get gratitude exercise"
                >
                  <Heart className="w-5 h-5 text-rose-500" />
                  <span className="text-[10px] font-medium text-muted-foreground">Gratitude</span>
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  className="h-auto flex flex-col items-center gap-1 px-2 py-2 rounded-xl hover:bg-violet-50 dark:hover:bg-violet-950/30 transition-colors"
                  onClick={() =>
                    onQuickExercise(
                      "Guide me through a vivid visualization of my thriving, wealthy life."
                    )
                  }
                  title="Visualization"
                  aria-label="Get visualization exercise"
                >
                  <Eye className="w-5 h-5 text-violet-500" />
                  <span className="text-[10px] font-medium text-muted-foreground">Visualize</span>
                </Button>
              </>
            )}
          </div>

          {/* Right side: Voice chat button - enables both listening AND audio responses */}
          <Button
            type="button"
            variant={listening ? "secondary" : "ghost"}
            onClick={handleVoiceChatToggle}
            disabled={isLoading}
            className={`relative flex-shrink-0 h-10 px-4 rounded-full gap-2 ${
              listening
                ? "bg-emerald-500/10 border border-emerald-500/40 text-emerald-700 ring-2 ring-emerald-500/20"
                : "hover:bg-muted"
            }`}
            title={listening ? "Stop voice chat" : "Start voice chat"}
            aria-label={listening ? "Stop voice chat (speaking & hearing)" : "Start voice chat (speaking & hearing)"}
            aria-pressed={listening}
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            <span className="text-sm font-medium">
              {listening ? "Stop voice chat" : "Voice chat"}
            </span>
            {listening && (
              <span
                className="pointer-events-none absolute inset-0 rounded-full animate-ping"
                style={{ boxShadow: "0 0 0 2px rgba(16,185,129,0.35)" }}
                aria-hidden
              />
            )}
          </Button>
        </div>

        {listening && (
          <VoiceVisualizer active className="w-full" inputLevel={micLevel} />
        )}

        {/* Disclaimer text */}
        <div className="text-center pt-2">
          <p className="text-[10px] text-muted-foreground/70 leading-tight">
            TWL AI provides general information only. Not medical, financial, therapeutic, or professional advice.
          </p>
        </div>
      </div>
    </div>
  );
}
