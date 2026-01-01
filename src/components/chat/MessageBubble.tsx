/**
 * Message Bubble Component
 * Displays individual user/assistant messages with suggested prompts
 */

import { memo } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { TwlAiMessage } from "@/types/aiCoach";

interface MessageBubbleProps {
  message: TwlAiMessage;
  isStreaming?: boolean;
  onSuggestionClick?: (suggestion: string) => void;
}

export const MessageBubble = memo(function MessageBubble({
  message,
  isStreaming = false,
  onSuggestionClick,
}: MessageBubbleProps) {
  const isUser = message.role === "user";
  const suggestions = message.metadata?.suggestions as string[] | undefined;

  return (
    <div
      className={cn(
        "flex w-full mb-6",
        isUser ? "justify-end" : "justify-start"
      )}
    >
      <div
        className={cn(
          "max-w-[85%] md:max-w-[75%]",
          isUser ? "items-end" : "items-start",
          "flex flex-col gap-3"
        )}
      >
        {/* Message Bubble */}
        <div
          className={cn(
            "rounded-2xl px-5 py-3 text-base leading-relaxed",
            isUser
              ? "bg-primary text-primary-foreground ml-auto"
              : "bg-muted text-foreground",
            isStreaming && "animate-pulse"
          )}
        >
          {/* Empty streaming state */}
          {isStreaming && !message.content && (
            <div className="flex gap-1.5 py-1">
              <div className="w-2 h-2 bg-current rounded-full animate-bounce [animation-delay:-0.3s]" />
              <div className="w-2 h-2 bg-current rounded-full animate-bounce [animation-delay:-0.15s]" />
              <div className="w-2 h-2 bg-current rounded-full animate-bounce" />
            </div>
          )}

          {/* Message content */}
          {message.content && (
            <div className="whitespace-pre-wrap break-words">
              {message.content}
            </div>
          )}
        </div>

        {/* Suggested Prompts (Assistant only) */}
        {!isUser && suggestions && suggestions.length > 0 && !isStreaming && (
          <div className="flex flex-col gap-2 w-full">
            <p className="text-xs text-muted-foreground px-1">
              Here's what you can ask next:
            </p>
            <div className="flex flex-wrap gap-2">
              {suggestions.map((suggestion, index) => (
                <Button
                  key={index}
                  variant="outline"
                  size="sm"
                  onClick={() => onSuggestionClick?.(suggestion)}
                  className="text-sm h-auto py-2 px-4 rounded-full hover:bg-primary hover:text-primary-foreground transition-colors"
                >
                  {suggestion}
                </Button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
});