/**
 * Thread Sidebar Component
 * Retractable sidebar with thread history grouped by Today/Past
 */

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { ChevronLeft, PenSquare, MoreVertical, Trash2, Edit } from "lucide-react";
import { cn } from "@/lib/utils";
import type { TwlAiThread, TwlThreadListResponse } from "@/types/aiCoach";

interface ThreadSidebarProps {
  threads: TwlThreadListResponse;
  currentThreadId: string | null;
  onClose: () => void;
  onSelectThread: (threadId: string) => void;
  onNewThread: () => void;
  onDeleteThread: (threadId: string) => void;
  onRenameThread: (threadId: string, newTitle: string) => void;
}

export function ThreadSidebar({
  threads,
  currentThreadId,
  onClose,
  onSelectThread,
  onNewThread,
  onDeleteThread,
  onRenameThread,
}: ThreadSidebarProps) {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [threadToDelete, setThreadToDelete] = useState<string | null>(null);

  const handleDeleteClick = (threadId: string) => {
    setThreadToDelete(threadId);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (threadToDelete) {
      onDeleteThread(threadToDelete);
      setThreadToDelete(null);
    }
    setDeleteDialogOpen(false);
  };

  const handleRenameClick = (thread: TwlAiThread) => {
    const newTitle = window.prompt(
      "Rename conversation:",
      thread.title || "Untitled"
    );
    if (newTitle && newTitle.trim()) {
      onRenameThread(thread.id, newTitle.trim());
    }
  };

  return (
    <>
      <div className="flex flex-col h-full bg-background border-r">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="shrink-0"
          >
            <ChevronLeft className="h-5 w-5" />
          </Button>
        </div>

        {/* New Chat Button */}
        <div className="p-4 border-b">
          <Button
            onClick={onNewThread}
            variant="outline"
            className="w-full justify-start gap-2"
          >
            <PenSquare className="h-4 w-4" />
            Start a new chat
          </Button>
        </div>

        {/* Thread Lists */}
        <ScrollArea className="flex-1">
          <div className="p-4 space-y-6">
            {/* Today Section */}
            {threads.today.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold text-muted-foreground uppercase mb-3">
                  Today
                </h3>
                <div className="space-y-1">
                  {threads.today.map((thread) => (
                    <ThreadItem
                      key={thread.id}
                      thread={thread}
                      isActive={thread.id === currentThreadId}
                      onSelect={() => onSelectThread(thread.id)}
                      onDelete={() => handleDeleteClick(thread.id)}
                      onRename={() => handleRenameClick(thread)}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Past Section */}
            {threads.past.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold text-muted-foreground uppercase mb-3">
                  Past
                </h3>
                <div className="space-y-1">
                  {threads.past.map((thread) => (
                    <ThreadItem
                      key={thread.id}
                      thread={thread}
                      isActive={thread.id === currentThreadId}
                      onSelect={() => onSelectThread(thread.id)}
                      onDelete={() => handleDeleteClick(thread.id)}
                      onRename={() => handleRenameClick(thread)}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Empty State */}
            {threads.today.length === 0 && threads.past.length === 0 && (
              <div className="text-center py-8 text-muted-foreground text-sm">
                No conversations yet.
                <br />
                Start a new chat to begin!
              </div>
            )}
          </div>
        </ScrollArea>
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete conversation?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete this conversation and all its messages.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteConfirm} className="bg-destructive hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

interface ThreadItemProps {
  thread: TwlAiThread;
  isActive: boolean;
  onSelect: () => void;
  onDelete: () => void;
  onRename: () => void;
}

function ThreadItem({
  thread,
  isActive,
  onSelect,
  onDelete,
  onRename,
}: ThreadItemProps) {
  return (
    <div
      className={cn(
        "group flex items-center gap-2 p-3 rounded-lg hover:bg-muted cursor-pointer transition-colors",
        isActive && "bg-muted"
      )}
    >
      <div className="flex-1 min-w-0" onClick={onSelect}>
        <p className="text-sm truncate">
          {thread.title || "Untitled conversation"}
        </p>
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <MoreVertical className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={onRename}>
            <Edit className="h-4 w-4 mr-2" />
            Rename
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onDelete} className="text-destructive">
            <Trash2 className="h-4 w-4 mr-2" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}