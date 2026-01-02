/**
 * Chat Composer Component
 * Input area for sending messages with voice support
 */

import { KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Send, Loader2, Mic, Phone, MicOff } from "lucide-react";

interface ChatComposerProps {
  input: string;
  setInput: (value: string) => void;
  onSend: () => void;
  isLoading: boolean;
  listening?: boolean;
  toggleListening?: () => void;
  onStartLiveCall?: () => void;
  micLevel?: number;
  placeholder?: string;
}

export function ChatComposer({
  input,
  setInput,
  onSend,
  isLoading,
  listening = false,
  toggleListening,
  onStartLiveCall,
  micLevel = 0,
  placeholder = "Ask your AI coach anything...",
}: ChatComposerProps) {
  const handleSend = () => {
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    onSend();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    // Send on Enter, new line on Shift+Enter
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/90 p-4">
      <div className="max-w-4xl mx-auto flex gap-2 items-end">
        {/* Voice-to-Text Button */}
        {toggleListening && (
          <Button
            onClick={toggleListening}
            disabled={isLoading}
            size="icon"
            variant={listening ? "default" : "outline"}
            className="h-[52px] w-[52px] shrink-0 relative"
            title="Voice to text"
          >
            {listening ? (
              <>
                <MicOff className="h-5 w-5" />
                {micLevel > 0 && (
                  <div 
                    className="absolute inset-0 bg-red-500/20 rounded-md animate-pulse"
                    style={{ opacity: micLevel / 100 }}
                  />
                )}
              </>
            ) : (
              <Mic className="h-5 w-5" />
            )}
          </Button>
        )}

        {/* Text Input */}
        <Textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={isLoading}
          className="min-h-[52px] max-h-[200px] resize-none flex-1"
          rows={1}
        />

        {/* Send Button */}
        <Button
          onClick={handleSend}
          disabled={!input.trim() || isLoading}
          size="icon"
          className="h-[52px] w-[52px] shrink-0"
        >
          {isLoading ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <Send className="h-5 w-5" />
          )}
        </Button>

        {/* Live Call Button */}
        {onStartLiveCall && (
          <Button
            onClick={onStartLiveCall}
            disabled={isLoading}
            size="icon"
            variant="outline"
            className="h-[52px] w-[52px] shrink-0"
            title="Start live voice conversation"
          >
            <Phone className="h-5 w-5" />
          </Button>
        )}
      </div>
    </div>
  );
}