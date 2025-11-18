
    import { Button } from "@/components/ui/button";
    import { Input } from "@/components/ui/input";
    import { Mic, MicOff, Send, Volume2, VolumeX, Loader2 } from "lucide-react";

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
      compact = false,
    }: ChatComposerProps) {
      return (
        <div className={`${compact ? "p-2" : "border-t p-4"} bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60`}>
          <div className={`flex gap-2 items-center ${compact ? "max-w-2xl" : "max-w-4xl"} mx-auto`}>
            <Button
              type="button"
              variant={listening ? "secondary" : "outline"}
              onClick={toggleListening}
              disabled={isLoading}
              size="icon"
              className={`flex-shrink-0 ${compact ? "h-10 w-10" : ""} ${listening ? "bg-red-500/10 border-red-500/40 text-red-600 animate-pulse" : ""}`}
              title={listening ? "Stop listening" : "Push to talk"}
            >
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </Button>

            <div className="flex-1 relative">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !isLoading) {
                    e.preventDefault();
                    onSend();
                  }
                }}
                placeholder={isLoading ? "Waiting for response..." : "Ask TWL AI Chat..."}
                className={`${compact ? "h-11 text-sm" : "h-12 text-base"} bg-muted/50 border-muted pr-12`}
                disabled={isLoading}
              />
              <button
                type="button"
                onClick={() => setTtsEnabled(!ttsEnabled)}
                className={`absolute ${compact ? "right-1.5 top-1.5 h-7 w-7" : "right-2 top-2 h-8 w-8"} rounded-full flex items-center justify-center border border-border text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors`}
                title={ttsEnabled ? "Disable voice responses" : "Enable voice responses"}
              >
                {ttsEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
            </div>

            <Button
              onClick={onSend}
              disabled={!input.trim() || isLoading}
              size="icon"
              className={`flex-shrink-0 ${compact ? "h-11 w-11" : "h-12 w-12"} bg-gradient-to-r from-emerald-600 to-blue-600 hover:opacity-90 text-white disabled:opacity-50`}
            >
              {isLoading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Send className="w-5 h-5" />
              )}
            </Button>
          </div>
        </div>
      );
    }
