import { useState, useEffect } from "react";
import { liveCallTranscriptService } from "@/services/liveCallTranscriptService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Phone, Trash2, Edit2, Clock, Calendar } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Database } from "@/integrations/supabase/types";

type LiveCallTranscript = Database["public"]["Tables"]["live_call_transcripts"]["Row"];

interface TranscriptHistoryPanelProps {
  userId: string;
  onSelectTranscript?: (transcript: LiveCallTranscript) => void;
}

export function TranscriptHistoryPanel({ userId, onSelectTranscript }: TranscriptHistoryPanelProps) {
  const [transcripts, setTranscripts] = useState<LiveCallTranscript[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedTranscript, setSelectedTranscript] = useState<LiveCallTranscript | null>(null);
  const [isRenameDialogOpen, setIsRenameDialogOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [transcriptToRename, setTranscriptToRename] = useState<LiveCallTranscript | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    loadTranscripts();
  }, [userId]);

  const loadTranscripts = async () => {
    setIsLoading(true);
    const data = await liveCallTranscriptService.getUserTranscripts(userId);
    setTranscripts(data);
    setIsLoading(false);
  };

  const handleDelete = async (transcriptId: string) => {
    const success = await liveCallTranscriptService.deleteTranscript(transcriptId);
    if (success) {
      toast({
        title: "Transcript deleted",
        description: "The transcript has been removed from your history.",
      });
      loadTranscripts();
    } else {
      toast({
        title: "Error",
        description: "Failed to delete transcript. Please try again.",
        variant: "destructive",
      });
    }
  };

  const openRenameDialog = (transcript: LiveCallTranscript) => {
    setTranscriptToRename(transcript);
    setNewTitle(transcript.title);
    setIsRenameDialogOpen(true);
  };

  const handleRename = async () => {
    if (!transcriptToRename || !newTitle.trim()) return;

    const success = await liveCallTranscriptService.renameTranscript(
      transcriptToRename.id,
      newTitle.trim()
    );

    if (success) {
      toast({
        title: "Transcript renamed",
        description: "The transcript title has been updated.",
      });
      setIsRenameDialogOpen(false);
      loadTranscripts();
    } else {
      toast({
        title: "Error",
        description: "Failed to rename transcript. Please try again.",
        variant: "destructive",
      });
    }
  };

  const formatDuration = (seconds?: number) => {
    if (!seconds) return "Unknown";
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "Unknown date";
    const date = new Date(dateString);
    return date.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-muted-foreground">Loading transcripts...</div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-4">
        <Phone className="w-5 h-5" />
        <h3 className="text-lg font-semibold">Call History</h3>
      </div>

      {transcripts.length === 0 ? (
        <div className="text-center p-8 text-muted-foreground">
          No call transcripts yet. Start a live call to create your first transcript!
        </div>
      ) : (
        <ScrollArea className="h-[400px]">
          <div className="space-y-2">
            {transcripts.map((transcript) => (
              <div
                key={transcript.id}
                className="p-4 border rounded-lg hover:bg-accent/50 transition-colors cursor-pointer"
                onClick={() => {
                  setSelectedTranscript(transcript);
                  onSelectTranscript?.(transcript);
                }}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium truncate">{transcript.title}</h4>
                    <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {formatDate(transcript.created_at)}
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatDuration(transcript.duration_seconds || undefined)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        openRenameDialog(transcript);
                      }}
                    >
                      <Edit2 className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(transcript.id);
                      }}
                    >
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      )}

      {/* Rename Dialog */}
      <Dialog open={isRenameDialogOpen} onOpenChange={setIsRenameDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename Transcript</DialogTitle>
            <DialogDescription>
              Enter a new title for this call transcript.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Input
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Enter new title..."
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleRename();
                }
              }}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsRenameDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleRename}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Transcript View Dialog */}
      {selectedTranscript && (
        <Dialog open={!!selectedTranscript} onOpenChange={() => setSelectedTranscript(null)}>
          <DialogContent className="max-w-2xl max-h-[80vh]">
            <DialogHeader>
              <DialogTitle>{selectedTranscript.title}</DialogTitle>
              <DialogDescription>
                {formatDate(selectedTranscript.created_at)} • Duration:{" "}
                {formatDuration(selectedTranscript.duration_seconds || undefined)}
              </DialogDescription>
            </DialogHeader>
            <ScrollArea className="h-[400px] pr-4">
              <div className="space-y-4">
                {(selectedTranscript.conversation_data as any[]).map((msg, idx) => (
                  <div
                    key={idx}
                    className={`p-4 rounded-lg ${
                      msg.role === "user" ? "bg-primary/10 ml-8" : "bg-accent mr-8"
                    }`}
                  >
                    <div className="font-medium mb-1">
                      {msg.role === "user" ? "You" : "AI Coach"}
                    </div>
                    <div className="text-sm">{msg.content}</div>
                    <div className="text-xs text-muted-foreground mt-2">
                      {new Date(msg.timestamp).toLocaleTimeString()}
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}