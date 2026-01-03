/**
 * Chat Composer Component
 * Input area for sending messages with voice support
 * Clean design with all actions on the right side
 */

import { useState, KeyboardEvent, FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Send, Mic, Phone } from "lucide-react";
import { cn } from "@/lib/utils";

interface ChatComposerProps {
  onSend: (message: string) => void;
  isStreaming?: boolean;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
  listening?: boolean;
  toggleListening?: () => void;
  micLevel?: number;
  onStartLiveCall?: () => void;
}

export function ChatComposer({
  onSend,
  isStreaming = false,
  disabled = false,
  placeholder = "Type your message...",
  className,
  listening = false,
  toggleListening,
  micLevel = 0,
  onStartLiveCall,
}: ChatComposerProps) {
  const [input, setInput] = useState("");

  const handleSend = () => {
    const trimmed = input.trim();
    if (!trimmed || isStreaming || disabled) return;
    
    onSend(trimmed);
    setInput("");
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    handleSend();
  };

  const isInputEmpty = !input.trim();
  const canSend = !isInputEmpty && !isStreaming && !disabled;

  return (
    <div className="border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="max-w-3xl mx-auto px-4 py-4">
        <form onSubmit={handleSubmit} className="flex items-end gap-2">
          <div className="relative flex items-center bg-card border border-border rounded-2xl shadow-sm w-full max-w-2xl mx-auto">
            {/* Text input - Full width */}
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={placeholder}
              disabled={disabled || isStreaming}
              rows={1}
              className={cn(
                "min-h-[56px] resize-none border-0 bg-transparent px-4 py-4 pr-24",
                "focus-visible:ring-0 focus-visible:ring-offset-0",
                "placeholder:text-muted-foreground/60"
              )}
            />

            {/* Action buttons - RIGHT side */}
            <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
              {!isInputEmpty ? (
                /* Send button when there's text */
                <Button
                  type="button"
                  size="icon"
                  onClick={handleSend}
                  disabled={!canSend}
                  className="h-10 w-10 rounded-full bg-primary hover:bg-primary/90"
                  aria-label="Send message"
                >
                  <Send className="h-5 w-5" />
                </Button>
              ) : (
                /* Voice buttons when input is empty */
                <>
                  {toggleListening && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={toggleListening}
                      disabled={disabled || isStreaming}
                      className={cn(
                        "h-10 w-10 rounded-full transition-colors",
                        listening && "bg-primary text-primary-foreground"
                      )}
                      aria-label={listening ? "Stop recording" : "Start voice input"}
                    >
                      <Mic className="h-5 w-5" />
                    </Button>
                  )}

                  {onStartLiveCall && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={onStartLiveCall}
                      disabled={disabled || isStreaming}
                      className="h-10 w-10 rounded-full"
                      aria-label="Start live call"
                    >
                      <Phone className="h-5 w-5" />
                    </Button>
                  )}
                </>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}