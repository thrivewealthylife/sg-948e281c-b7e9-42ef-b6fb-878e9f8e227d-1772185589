
    import { Sparkles, Loader2 } from "lucide-react";
    import { useEffect, useRef } from "react";

    export interface ChatMessage {
      role: "user" | "assistant";
      content: string;
    }

    interface MessageListProps {
      messages: ChatMessage[];
      isLoading: boolean;
    }

    export function MessageList({ messages, isLoading }: MessageListProps) {
      const endRef = useRef<HTMLDivElement>(null);

      useEffect(() => {
        endRef.current?.scrollIntoView({ behavior: "smooth" });
      }, [messages, isLoading]);

      return (
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3 sm:space-y-4">
          {messages.map((message, index) => (
            <div
              key={index}
              className={`flex ${message.role === "user" ? "justify-end" : "justify-start"} animate-in fade-in slide-in-from-bottom-2 duration-300`}
            >
              <div
                className={`max-w-[85%] rounded-2xl p-3 sm:p-4 ${
                  message.role === "user"
                    ? "bg-gradient-to-r from-emerald-600 to-blue-600 text-white"
                    : "bg-muted text-foreground border border-border/50"
                }`}
              >
                {message.role === "assistant" && (
                  <div className="flex items-center gap-2 mb-2">
                    <Sparkles className="w-4 h-4 text-emerald-600" />
                    <span className="text-xs font-semibold text-emerald-600">TWL AI Chat</span>
                  </div>
                )}
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.content}</p>
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start animate-in fade-in slide-in-from-bottom-2 duration-300">
              <div className="max-w-[85%] rounded-2xl p-3 sm:p-4 bg-muted border border-border/50">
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
 