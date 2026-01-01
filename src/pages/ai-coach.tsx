"use client";

/**
 * AI Coach Page
 * Mindvalley-style chat interface with retractable sidebar
 */

import { Button } from "@/components/ui/button";
import { Menu, Loader2, Settings, Trash2, X, MessageSquare } from "lucide-react";
import { ChatWindow } from "@/components/chat/ChatWindow";
import { ChatComposer } from "@/components/chat/ChatComposer";
import { ThreadSidebar } from "@/components/chat/ThreadSidebar";
import { useAiCoach } from "@/hooks/useAiCoach";
import SEO from "@/components/SEO";
import { useRouter } from "next/router";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useState, useEffect } from "react";

export default function AICoachPage() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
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

  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleSuggestionClick = (suggestion: string) => {
    sendMessage(suggestion);
  };

  const handleClose = () => {
    router.push("/");
  };

  const handleDeleteCurrentThread = async () => {
    if (currentThread?.id) {
      await deleteThread(currentThread.id);
      setShowDeleteDialog(false);
    }
  };

  if (!mounted) {
    return null;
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
              title="Toggle chat history"
            >
              <Menu className="h-5 w-5" />
            </Button>
            <h1 className="text-lg font-semibold">TWL AI Coach</h1>
          </div>

          {/* Top Action Icons */}
          <div className="flex items-center gap-2">
            {/* Loading indicator */}
            {(isLoadingThreads || isLoadingMessages) && (
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            )}
            
            {/* Chat History Toggle (Mobile) */}
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleSidebar}
              className="shrink-0 md:hidden"
              title="Chat history"
            >
              <MessageSquare className="h-5 w-5" />
            </Button>

            {/* Settings */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => router.push("/settings")}
              className="shrink-0"
              title="Settings"
            >
              <Settings className="h-5 w-5" />
            </Button>

            {/* Delete Current Thread */}
            {currentThread && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowDeleteDialog(true)}
                className="shrink-0 text-destructive hover:text-destructive"
                title="Delete thread"
              >
                <Trash2 className="h-5 w-5" />
              </Button>
            )}

            {/* Close */}
            <Button
              variant="ghost"
              size="icon"
              onClick={handleClose}
              className="shrink-0"
              title="Close"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 flex overflow-hidden relative">
          {/* Sidebar Panel - Only render when open on mobile, always render on desktop */}
          {(isSidebarOpen || typeof window === 'undefined') && (
            <div
              className={`absolute inset-y-0 left-0 z-50 w-80 bg-background border-r shadow-xl transition-transform duration-300 md:relative md:shadow-none md:block ${
                isSidebarOpen ? "translate-x-0" : "-translate-x-full"
              }`}
            >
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
          )}

          {/* Overlay backdrop (Mobile only) */}
          {isSidebarOpen && (
            <div
              className="absolute inset-0 bg-black/50 z-40 md:hidden"
              onClick={closeSidebar}
            />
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
            <ChatComposer onSend={sendMessage} isStreaming={isStreaming} />
          </div>
        </div>
      </div>

      {/* Delete Thread Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Thread?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this thread? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteCurrentThread}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}