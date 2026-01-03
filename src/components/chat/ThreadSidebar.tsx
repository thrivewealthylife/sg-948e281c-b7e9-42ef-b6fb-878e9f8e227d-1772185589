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
import { Plus, MessageSquare, Pencil, Trash2, Check, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

interface Thread {
  id: string;
  title: string;
  created_at: string;
}

interface ThreadSidebarProps {
  threads: {
    today: Thread[];
    past: Thread[];
  };
  currentThreadId: string | null;
  onSelectThread: (threadId: string) => void;
  onNewThread: () => void;
  onDeleteThread: (threadId: string) => void;
  onRenameThread: (threadId: string, newTitle: string) => void;
}

export function ThreadSidebar({
  threads,
  currentThreadId,
  onSelectThread,
  onNewThread,
  onDeleteThread,
  onRenameThread,
}: ThreadSidebarProps) {
  const [editingThreadId, setEditingThreadId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [deleteThreadId, setDeleteThreadId] = useState<string | null>(null);

  const handleStartEdit = (thread: Thread) => {
    setEditingThreadId(thread.id);
    setEditingTitle(thread.title);
  };

  const handleSaveEdit = () => {
    if (editingThreadId && editingTitle.trim()) {
      onRenameThread(editingThreadId, editingTitle.trim());
      setEditingThreadId(null);
      setEditingTitle("");
    }
  };

  const handleCancelEdit = () => {
    setEditingThreadId(null);
    setEditingTitle("");
  };

  const handleDeleteClick = (threadId: string) => {
    setDeleteThreadId(threadId);
  };

  const handleConfirmDelete = () => {
    if (deleteThreadId) {
      onDeleteThread(deleteThreadId);
      setDeleteThreadId(null);
    }
  };

  const renderThread = (thread: Thread) => {
    const isActive = thread.id === currentThreadId;
    const isEditing = thread.id === editingThreadId;

    return (
      <div
        key={thread.id}
        className={cn(
          "group relative flex items-center gap-2 p-3 rounded-lg transition-colors",
          isActive
            ? "bg-brand-primary/10 border border-brand-primary/20"
            : "hover:bg-accent border border-transparent"
        )}
      >
        {isEditing ? (
          <div className="flex-1 flex items-center gap-2">
            <Input
              value={editingTitle}
              onChange={(e) => setEditingTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSaveEdit();
                if (e.key === "Escape") handleCancelEdit();
              }}
              className="h-8 text-sm"
              autoFocus
            />
            <Button
              size="sm"
              variant="ghost"
              onClick={handleSaveEdit}
              className="h-8 w-8 p-0"
            >
              <Check className="h-4 w-4 text-green-600" />
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={handleCancelEdit}
              className="h-8 w-8 p-0"
            >
              <X className="h-4 w-4 text-red-600" />
            </Button>
          </div>
        ) : (
          <>
            <button
              onClick={() => onSelectThread(thread.id)}
              className="flex-1 flex items-start gap-2 text-left min-w-0"
            >
              <MessageSquare className="h-4 w-4 mt-0.5 flex-shrink-0 text-muted-foreground" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{thread.title}</p>
                <p className="text-xs text-muted-foreground">
                  {new Date(thread.created_at).toLocaleDateString()}
                </p>
              </div>
            </button>

            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => handleStartEdit(thread)}
                className="h-7 w-7 p-0"
              >
                <Pencil className="h-3.5 w-3.5" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => handleDeleteClick(thread.id)}
                className="h-7 w-7 p-0 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          </>
        )}
      </div>
    );
  };

  return (
    <>
      <div className="flex flex-col h-full">
        <div className="p-4 border-b">
          <Button onClick={onNewThread} className="w-full" size="sm">
            <Plus className="h-4 w-4 mr-2" />
            New Chat
          </Button>
        </div>

        <ScrollArea className="flex-1 px-4">
          <div className="space-y-6 py-4">
            {threads.today.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Today
                  </h3>
                  <Badge variant="secondary" className="h-5 text-xs">
                    {threads.today.length}
                  </Badge>
                </div>
                <div className="space-y-2">
                  {threads.today.map(renderThread)}
                </div>
              </div>
            )}

            {threads.past.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Previous
                  </h3>
                  <Badge variant="secondary" className="h-5 text-xs">
                    {threads.past.length}
                  </Badge>
                </div>
                <div className="space-y-2">
                  {threads.past.map(renderThread)}
                </div>
              </div>
            )}

            {threads.today.length === 0 && threads.past.length === 0 && (
              <div className="text-center py-8">
                <MessageSquare className="h-12 w-12 mx-auto mb-3 text-muted-foreground/30" />
                <p className="text-sm text-muted-foreground">
                  No chat history yet
                </p>
                <p className="text-xs text-muted-foreground/60 mt-1">
                  Start a conversation to see it here
                </p>
              </div>
            )}
          </div>
        </ScrollArea>
      </div>

      <AlertDialog open={!!deleteThreadId} onOpenChange={() => setDeleteThreadId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Chat?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete this conversation. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}