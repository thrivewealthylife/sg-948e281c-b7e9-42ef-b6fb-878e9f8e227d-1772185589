
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Mic, MicOff, Send, Loader2 } from "lucide-react";
import { VoiceVisualizer } from "@/components/chat/VoiceVisualizer";

interface ChatComposerProps {
  input: string;
  setInput: (v: string) => void;
  onSend: () => void;
  isLoading: boolean;
  listening: boolean;
  toggleListening: () => void;
  ttsEnabled: boolean;
  setTtsEnabled: (v: boolean) => void;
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
  compact = false,
  micLevel = 0,
}: ChatComposerProps) {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !isLoading) {
      e.preventDefault();
      onSend();
    }
  };

  return (
    <div
      className="p-4 bg-background"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="max-w-4xl mx-auto">
        <div className="flex gap-3 items-end">
          <Button
            type="button"
            variant={listening ? "secondary" : "ghost"}
            onClick={toggleListening}
            disabled={isLoading}
            size="icon"
            className={`relative flex-shrink-0 h-12 w-12 rounded-full ${
              listening
                ? "bg-emerald-500/10 border border-emerald-500/40 text-emerald-700 ring-2 ring-emerald-500/20"
                : "hover:bg-muted"
            }`}
            title={listening ? "Stop listening" : "Start listening"}
            aria-label={listening ? "Stop listening" : "Start listening"}
            aria-pressed={listening}
          >
            {listening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            {listening && (
              <span
                className="pointer-events-none absolute inset-0 rounded-full animate-ping"
                style={{ boxShadow: "0 0 0 2px rgba(16,185,129,0.35)" }}
                aria-hidden
              />
            )}
          </Button>

          <div className="flex-1">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                listening
                  ? "Listening… speak now"
                  : isLoading
                    ? "Waiting for response..."
                    : "Share what you need support with today..."
              }
              className="min-h-[52px] max-h-40 resize-none bg-muted/50 border-muted rounded-2xl text-base leading-relaxed overflow-y-auto px-4 py-3"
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
              <Send className="w-5 h-5" />
            )}
          </Button>
        </div>

        {listening && (
          <VoiceVisualizer active className="mt-2 w-full" inputLevel={micLevel} />
        )}
      </div>
    </div>
  );
}
