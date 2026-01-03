/**
 * Chat Window Component
 * Displays message history with auto-scroll
 */

import { useEffect, useRef } from "react";
import { MessageBubble } from "./MessageBubble";
import { Sparkles } from "lucide-react";
import type { TwlAiMessage } from "@/types/aiCoach";
import { MessageList, ChatMessage } from "./MessageList";
import { ChatComposer } from "./ChatComposer";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { History, Settings } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ThreadSidebar } from "./ThreadSidebar";

interface ChatWindowProps {
  messages: TwlAiMessage[];
  isStreaming: boolean;
  onSuggestionClick: (suggestion: string) => void;
  onSendMessage: (message: string) => void;
  isLoading?: boolean;
  threads?: {
    today: Array<{ id: string; title: string; created_at: string }>;
    past: Array<{ id: string; title: string; created_at: string }>;
  };
  currentThreadId?: string | null;
  onSelectThread?: (threadId: string) => void;
  onNewThread?: () => void;
  onDeleteThread?: (threadId: string) => void;
  onRenameThread?: (threadId: string, newTitle: string) => void;
}

export function ChatWindow({
  messages,
  isStreaming,
  onSuggestionClick,
  onSendMessage,
  isLoading = false,
  threads = { today: [], past: [] },
  currentThreadId = null,
  onSelectThread = () => {},
  onNewThread = () => {},
  onDeleteThread = () => {},
  onRenameThread = () => {},
}: ChatWindowProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const shouldAutoScroll = useRef(true);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  // Auto-scroll to bottom when new messages arrive or during streaming
  useEffect(() => {
    if (shouldAutoScroll.current && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isStreaming]);

  // Track user scroll behavior
  const handleScroll = () => {
    if (!scrollRef.current) return;
    
    const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
    const isNearBottom = scrollHeight - scrollTop - clientHeight < 100;
    shouldAutoScroll.current = isNearBottom;
  };

  // Empty state
  if (messages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="text-center max-w-md space-y-4">
          <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
            <Sparkles className="w-8 h-8 text-primary" />
          </div>
          <h3 className="text-xl font-semibold">Start a Conversation</h3>
          <p className="text-muted-foreground">
            Ask your AI coach about mindset, wealth alignment, daily practices, or anything else you need support with.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={scrollRef}
      onScroll={handleScroll}
      className="flex-1 overflow-y-auto p-4 md:p-6"
    >
      <div className="max-w-4xl mx-auto">
        {messages.map((message) => (
          <MessageBubble
            key={message.id}
            message={message}
            isStreaming={
              isStreaming &&
              message.role === "assistant" &&
              message.metadata?.status === "streaming"
            }
            onSuggestionClick={onSuggestionClick}
          />
        ))}
      </div>
    </div>
  );
}