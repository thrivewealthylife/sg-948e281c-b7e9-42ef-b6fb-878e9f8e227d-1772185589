import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Mic, MicOff, ArrowUp, Loader2, Sparkles, Moon, Heart, Eye } from "lucide-react";
import { VoiceVisualizer } from "@/components/chat/VoiceVisualizer";
import { useI18n } from "@/contexts/I18nContext";
import { useTranslation } from "react-i18next";

interface ChatComposerProps {
  input: string;
  setInput: (v: string) => void;
  onSend: () => void;
  isLoading: boolean;
  listening: boolean;
  toggleListening: () => void;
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
  onQuickExercise,
  compact = false,
  micLevel = 0,
}: ChatComposerProps) {
  const { t } = useTranslation("aiCoach");
  
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !isLoading) {
      e.preventDefault();
      onSend();
    }
  };

  return (
    <div className="p-2 sm:p-3 bg-background space-y-2 max-h-[20vh] overflow-y-auto">
      {/* Text input + Send button */}
      <div className="flex gap-2 items-end">
        <div className="flex-1 relative">
          {listening && (
            <div className="absolute inset-0 pointer-events-none z-0">
              <VoiceVisualizer 
                active 
                inputLevel={micLevel} 
                bars={20} 
                height="100%" 
                className="w-full h-full rounded-xl opacity-50" 
              />
            </div>
          )}
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              listening
                ? "Listening… speak now"
                : isLoading
                  ? "Waiting for response..."
                  : t("messagePlaceholder")
            }
            className={`min-h-[44px] max-h-20 resize-none rounded-xl text-sm leading-relaxed overflow-y-auto px-3 py-2 pr-12 relative z-10 transition-colors duration-200 ${
              listening 
                ? "bg-transparent border-emerald-500/50 placeholder:text-emerald-700/70 dark:placeholder:text-emerald-300/70" 
                : "bg-muted/50 border-muted"
            }`}
            disabled={isLoading || listening}
          />
        </div>

        <Button
          onClick={onSend}
          disabled={!input.trim() || isLoading || listening}
          size="icon"
          className="flex-shrink-0 h-10 w-10 rounded-full bg-gradient-to-r from-emerald-600 to-blue-600 hover:opacity-90 text-white disabled:opacity-50 shadow-md"
          aria-label="Send message"
        >
          {isLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <ArrowUp className="w-4 h-4" />
          )}
        </Button>
      </div>

      {/* Exercise buttons (left) + Voice chat button (right) */}
      <div className="flex items-center justify-between gap-2">
        {/* Left side: Four exercise icon buttons */}
        <div className="flex items-center gap-1.5">
          {onQuickExercise && (
            <>
              <Button
                type="button"
                variant="ghost"
                className="h-auto flex flex-col items-center gap-1 px-2 py-2 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-950/30 transition-colors"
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
                className="h-auto flex flex-col items-center gap-1 px-2 py-2 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-950/30 transition-colors"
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
                className="h-auto flex flex-col items-center gap-1 px-2 py-2 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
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
                className="h-auto flex flex-col items-center gap-1 px-2 py-2 rounded-lg hover:bg-violet-50 dark:hover:bg-violet-950/30 transition-colors"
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

        {/* Right side: Voice chat button */}
        <Button
          type="button"
          variant={listening ? "secondary" : "ghost"}
          onClick={toggleListening}
          disabled={isLoading}
          className={`relative flex-shrink-0 h-8 px-3 rounded-full gap-1.5 text-xs ${
            listening
              ? "bg-emerald-500/10 border border-emerald-500/40 text-emerald-700"
              : "hover:bg-muted"
          }`}
          title={listening ? "Stop voice chat" : "Start voice chat"}
          aria-label={listening ? "Stop voice chat" : "Start voice chat"}
          aria-pressed={listening}
        >
          {listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
          <span className="text-xs font-medium hidden sm:inline">
            {listening ? "Stop" : "Voice"}
          </span>
        </Button>
      </div>
    </div>
  );
}
