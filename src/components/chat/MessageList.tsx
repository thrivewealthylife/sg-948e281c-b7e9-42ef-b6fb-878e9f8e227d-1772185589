import { Loader2 } from "lucide-react";
import { useEffect, useRef } from "react";
import { QuickReplyTabs } from "@/components/chat/QuickReplyTabs";
import { extractOptions } from "@/lib/chatOptions";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface MessageListProps {
  messages: ChatMessage[];
  isLoading: boolean;
  greetingName?: string;
  onQuickSelect?: (prompt: string) => void;
  showInlineOptions?: boolean;
  defaultChipGroups?: {
    id: string;
    label: string;
    options: { id: string; label: string; prompt: string }[];
  }[];
}

export function MessageList({ messages, isLoading, greetingName, onQuickSelect, showInlineOptions = true, defaultChipGroups }: MessageListProps) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  return (
    <div
      className="h-full overflow-y-auto px-2 sm:px-4 py-4 space-y-3 sm:space-y-4 scroll-smooth"
      role="log"
      aria-live="polite"
      aria-relevant="additions text"
      id="twl-chat-log"
    >
      {greetingName && messages.length === 0 && (
        <div className="flex justify-start animate-in fade-in slide-in-from-bottom-2 duration-300">
          <div className="max-w-[85%] rounded-2xl px-3 py-2 bg-gradient-to-br from-muted/60 to-background/40 text-foreground border border-emerald-500/15 shadow-sm">
            <p className="text-sm leading-relaxed">Hi, {greetingName} 👋</p>
          </div>
        </div>
      )}

      {messages.map((message, index) => {
        const maybeOptions = message.role === "assistant" ? extractOptions(message.content) : [];
        const isLastAssistant = message.role === "assistant" && index === messages.length - 1;
        return (
          <div
            key={index}
            className={`flex ${message.role === "user" ? "justify-end" : "justify-start"} animate-in fade-in slide-in-from-bottom-2 duration-300`}
          >
            <div
              className={`max-w-[85%] rounded-2xl p-3 sm:p-3.5 ${
                message.role === "user"
                  ? "bg-gradient-to-r from-emerald-600 to-blue-600 text-white shadow-[0_8px_24px_rgba(16,185,129,0.22)]"
                  : "bg-gradient-to-br from-muted/60 to-background/40 text-foreground border border-emerald-500/15 shadow-sm"
              }`}
            >
              <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">{message.content}</p>
              {showInlineOptions && maybeOptions.length >= 2 && onQuickSelect && (
                <div className="mt-2">
                  <QuickReplyTabs
                    groups={[
                      {
                        id: "options",
                        label: "Options",
                        options: maybeOptions.map((opt, i) => ({
                          id: `opt-${index}-${i}`,
                          label: opt,
                          prompt: opt
                        }))
                      }
                    ]}
                    onSelect={onQuickSelect}
                    disabled={false}
                    compact
                  />
                </div>
              )}
              {showInlineOptions && isLastAssistant && onQuickSelect && (!maybeOptions || maybeOptions.length < 2) && defaultChipGroups && defaultChipGroups.length > 0 && (
                <div className="mt-2">
                  <QuickReplyTabs
                    groups={defaultChipGroups}
                    onSelect={onQuickSelect}
                    disabled={false}
                    compact
                  />
                </div>
              )}
            </div>
          </div>
        );
      })}
      {isLoading && (
        <div className="flex justify-start animate-in fade-in slide-in-from-bottom-2 duration-300">
          <div className="max-w-[85%] rounded-2xl p-3 sm:p-3.5 bg-gradient-to-br from-muted/60 to-background/40 border border-emerald-500/15">
            <div className="flex items-center gap-3">
              <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
              <span className="text-sm text-muted-foreground">Generating...</span>
            </div>
          </div>
        </div>
      )}
      <div ref={endRef} />
    </div>
  );
}
