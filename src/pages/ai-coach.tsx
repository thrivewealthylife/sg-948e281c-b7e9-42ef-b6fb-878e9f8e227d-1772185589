/**
 * AI Coach Page
 * Mindvalley-style chat interface with retractable sidebar
 */

import { Button } from "@/components/ui/button";
import { Menu, Loader2 } from "lucide-react";
import { ChatWindow } from "@/components/chat/ChatWindow";
import { ChatComposer } from "@/components/chat/ChatComposer";
import { ThreadSidebar } from "@/components/chat/ThreadSidebar";
import { useAiCoach } from "@/hooks/useAiCoach";
import SEO from "@/components/SEO";
import { cn } from "@/lib/utils";
import { useState, useEffect } from "react";

export default function AICoachPage() {
  const [isMounted, setIsMounted] = useState(false);
  
  const {
    threads,
    currentThread,
    messages,
    isSidebarOpen,
    isStreaming,
    isLoadingThreads,
    isLoadingMessages,
    sendMessage,
    selectThread,
    createNewThread,
    deleteThread,
    renameThread,
    toggleSidebar,
    closeSidebar,
    error,
  } = useAiCoach();

  // Ensure component is mounted before rendering dynamic content
  useEffect(() => {
    setIsMounted(true);
  }, []);

  const handleSuggestionClick = (suggestion: string) => {
    sendMessage(suggestion);
  };

  // Show loading state during SSR
  if (!isMounted) {
    return (
      <>
        <SEO
          title="AI Coach - Thrive Wealthy Life"
          description="Your personal AI coach for mindset, wealth alignment, and daily practices"
        />
        <div className="fixed inset-0 flex items-center justify-center bg-background">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </>
    );
  }

  return (
    <>
      <SEO
        title="AI Coach - Thrive Wealthy Life"
        description="Your personal AI coach for mindset, wealth alignment, and daily practices"
      />

      <div className="fixed inset-0 flex flex-col bg-background">
        {/* Top Bar */}
        <div className="flex items-center justify-between h-16 px-4 border-b shrink-0">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleSidebar}
              className="shrink-0"
            >
              <Menu className="h-5 w-5" />
            </Button>
            <h1 className="text-lg font-semibold">TWL AI Coach</h1>
          </div>

          {/* Loading indicator */}
          {(isLoadingThreads || isLoadingMessages) && (
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          )}
        </div>

        {/* Main Content Area */}
        <div className="flex-1 flex overflow-hidden relative">
          {/* Sidebar - Only render when open */}
          {isSidebarOpen && (
            <>
              {/* Sidebar Panel */}
              <div className="absolute inset-y-0 left-0 z-50 w-80 bg-background border-r shadow-xl animate-in slide-in-from-left duration-300 md:relative md:shadow-none">
                <ThreadSidebar
                  threads={threads}
                  currentThreadId={currentThread?.id || null}
                  onClose={closeSidebar}
                  onSelectThread={selectThread}
                  onNewThread={createNewThread}
                  onDeleteThread={deleteThread}
                  onRenameThread={renameThread}
                />
              </div>

              {/* Overlay backdrop (Mobile only) */}
              <div
                className="absolute inset-0 bg-black/50 z-40 md:hidden"
                onClick={closeSidebar}
              />
            </>
          )}

          {/* Chat Area */}
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Error Display */}
            {error && (
              <div className="bg-destructive/10 text-destructive px-4 py-3 text-sm border-b">
                {error}
              </div>
            )}

            {/* Messages */}
            <ChatWindow
              messages={messages}
              isStreaming={isStreaming}
              onSuggestionClick={handleSuggestionClick}
            />

            {/* Composer */}
            <ChatComposer
              onSend={sendMessage}
              isStreaming={isStreaming}
            />
          </div>
        </div>
      </div>
    </>
  );
}