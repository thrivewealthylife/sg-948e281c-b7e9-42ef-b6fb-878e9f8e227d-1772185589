"use client";

/**
 * AI Coach Page - Full Featured
 * Combines text chat with thread management AND voice coaching
 */

import { Button } from "@/components/ui/button";
import { Menu, Loader2, Settings, Trash2, X, MessageSquare, Mic } from "lucide-react";
import { ChatWindow } from "@/components/chat/ChatWindow";
import { ChatComposer } from "@/components/chat/ChatComposer";
import { ThreadSidebar } from "@/components/chat/ThreadSidebar";
import { VoiceCoach } from "@/components/chat/VoiceCoach";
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
import { useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function AICoachPage() {
  const router = useRouter();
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
  const [activeMode, setActiveMode] = useState<"chat" | "voice">("chat");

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

  return (
    <>
      <SEO
        title="AI Coach - Thrive Wealthy Life"
        description="Your personal AI coach for mindset, wealth alignment, and daily practices"
      />

      <AppLayout hideTopMenu fullBleed noBottomSafeArea>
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

              {/* Delete Current Thread (only in chat mode) */}
              {currentThread && activeMode === "chat" && (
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
            {/* Sidebar Panel - controlled by isSidebarOpen (only in chat mode) */}
            {isSidebarOpen && activeMode === "chat" && (
              <div className="absolute inset-y-0 left-0 z-50 w-80 bg-background border-r shadow-xl md:relative md:shadow-none md:block">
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

            {/* Overlay backdrop (Mobile only, chat mode) */}
            {isSidebarOpen && activeMode === "chat" && (
              <div
                className="absolute inset-0 bg-black/50 z-40 md:hidden"
                onClick={closeSidebar}
              />
            )}

            {/* Main Content - Tabs for Chat vs Voice */}
            <div className="flex-1 flex flex-col overflow-hidden">
              <Tabs value={activeMode} onValueChange={(v) => setActiveMode(v as "chat" | "voice")} className="flex-1 flex flex-col overflow-hidden">
                <TabsList className="w-full justify-start rounded-none border-b bg-background px-4">
                  <TabsTrigger value="chat" className="gap-2">
                    <MessageSquare className="h-4 w-4" />
                    Chat
                  </TabsTrigger>
                  <TabsTrigger value="voice" className="gap-2">
                    <Mic className="h-4 w-4" />
                    Voice
                  </TabsTrigger>
                </TabsList>

                {/* Chat Mode */}
                <TabsContent value="chat" className="flex-1 flex flex-col overflow-hidden mt-0 data-[state=inactive]:hidden">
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
                </TabsContent>

                {/* Voice Mode */}
                <TabsContent value="voice" className="flex-1 overflow-y-auto mt-0 data-[state=inactive]:hidden">
                  <div className="container mx-auto py-8 px-4 max-w-4xl">
                    <VoiceCoach />
                  </div>
                </TabsContent>
              </Tabs>
            </div>
          </div>
        </div>
      </AppLayout>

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