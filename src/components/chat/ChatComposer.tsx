import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Mic, ArrowUp, Phone, Square } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

interface ChatComposerProps {
  input: string;
  setInput: (value: string) => void;
  onSend: () => void;
  isLoading: boolean;
  listening: boolean;
  toggleListening: () => void;
  onStartLiveCall?: () => void;
  micLevel?: number;
}

export function ChatComposer({
  input,
  setInput,
  onSend,
  isLoading,
  listening,
  toggleListening,
  onStartLiveCall,
  micLevel = 0,
}: ChatComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [isFocused, setIsFocused] = useState(false);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 150)}px`;
    }
  }, [input]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      onSend();
    }
  };

  const hasText = input.trim().length > 0;
  
  // Show Voice & Live icons ONLY when input is empty and NOT recording
  const showVoiceAndLiveIcons = !hasText && !listening;
  
  // Show Send arrow ONLY when there is text
  const showSendArrow = hasText;

  // Render mic visualizer bars when listening
  const renderVisualizer = () => {
    const bars = 5;
    return (
      <div className="flex items-center gap-1 h-full mx-2">
        {[...Array(bars)].map((_, i) => (
          <motion.div
            key={i}
            animate={{
              height: Math.max(4, Math.min(24, micLevel * (Math.random() * 2 + 0.5))),
            }}
            className="w-1 bg-red-500 rounded-full"
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="p-4 bg-background border-t">
      <div className={cn(
        "relative flex items-end gap-2 p-2 rounded-xl border bg-slate-50 dark:bg-slate-900 transition-all duration-200",
        isFocused && "ring-2 ring-blue-500/20 border-blue-500/50",
        listening && "ring-2 ring-red-500/20 border-red-500/50 bg-red-50/50 dark:bg-red-950/10"
      )}>
        {/* Input Area */}
        <div className="flex-1 relative">
          {listening ? (
            <div className="h-[44px] flex items-center px-3 text-red-600 dark:text-red-400 font-medium animate-pulse">
              {renderVisualizer()}
              <span className="ml-2">Listening...</span>
            </div>
          ) : (
            <Textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              placeholder="Type your message..."
              className="min-h-[44px] max-h-[150px] w-full resize-none border-0 bg-transparent focus-visible:ring-0 px-3 py-3 text-base placeholder:text-muted-foreground/60 scrollbar-hide"
              rows={1}
            />
          )}
        </div>

        {/* Action Buttons Area */}
        <div className="flex items-center gap-1 pb-1">
          <AnimatePresence mode="wait">
            
            {/* STATE 1: Empty Input - Show Mic & Live Call */}
            {showVoiceAndLiveIcons && (
              <motion.div 
                key="empty-actions"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="flex items-center gap-1"
              >
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-9 w-9 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-full transition-colors"
                  onClick={toggleListening}
                  title="Voice Input"
                >
                  <Mic className="h-5 w-5" />
                </Button>
                
                {onStartLiveCall && (
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-9 w-9 text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-900/20 rounded-full transition-colors"
                    onClick={onStartLiveCall}
                    title="Live Conversation"
                  >
                    <Phone className="h-5 w-5" />
                  </Button>
                )}
              </motion.div>
            )}

            {/* STATE 2: Recording - Show Stop Button */}
            {listening && (
              <motion.div
                key="recording-actions"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
              >
                <Button
                  size="icon"
                  variant="destructive"
                  className="h-9 w-9 rounded-full shadow-sm hover:scale-105 transition-transform"
                  onClick={toggleListening}
                  title="Stop Recording"
                >
                  <Square className="h-4 w-4 fill-current" />
                </Button>
              </motion.div>
            )}

            {/* STATE 3: Text Present - Show Send Arrow */}
            {showSendArrow && (
              <motion.div
                key="send-action"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
              >
                <Button
                  size="icon"
                  className={cn(
                    "h-9 w-9 rounded-full transition-all duration-200",
                    isLoading ? "bg-muted text-muted-foreground" : "bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm"
                  )}
                  onClick={onSend}
                  disabled={isLoading}
                  title="Send Message"
                >
                  <ArrowUp className="h-5 w-5" />
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}