import { useState, useEffect } from "react";
import { liveCallTranscriptService } from "@/services/liveCallTranscriptService";
import { agentChatService } from "@/services/agentChatService";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Trash2, Phone, MessageSquare, Clock, Calendar, Edit2, Check, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface TranscriptMessage {
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

interface LiveCallTranscript {
  id: string;
  title: string;
  transcript: TranscriptMessage[];
  duration_seconds: number;
  message_count: number;
  created_at: string;
  language?: string;
}

interface ChatThread {
  id: string;
  title: string | null;
  created_at: string;
  updated_at: string;
  message_count?: number;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  created_at: string;
}

interface TranscriptHistoryPanelProps {
  userId: string;
  onSelectTranscript?: (transcript: LiveCallTranscript) => void;
}

export function TranscriptHistoryPanel({ userId, onSelectTranscript }: TranscriptHistoryPanelProps) {
  const [liveTranscripts, setLiveTranscripts] = useState<LiveCallTranscript[]>([]);
  const [chatThreads, setChatThreads] = useState<ChatThread[]>([]);
  const [selectedTranscript, setSelectedTranscript] = useState<LiveCallTranscript | null>(null);
  const [selectedThread, setSelectedThread] = useState<{ thread: ChatThread; messages: ChatMessage[] } | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    if (userId) {
      loadHistory();
    }
  }, [userId]);

  const loadHistory = async () => {
    setLoading(true);
    try {
      // Load live call transcripts
      const transcriptsData = await liveCallTranscriptService.getUserTranscripts(userId);
      // Map DB response to component state
      const mappedTranscripts: LiveCallTranscript[] = transcriptsData.map((t) => {
        const transcriptMessages = (t.conversation_data as unknown) as TranscriptMessage[];
        return {
          id: t.id,
          title: t.title || "Untitled Call",
          transcript: transcriptMessages,
          duration_seconds: t.duration_seconds || 0,
          message_count: Array.isArray(transcriptMessages) ? transcriptMessages.length : 0,
          created_at: t.created_at || new Date().toISOString(),
          language: t.language || undefined,
        };
      });
      setLiveTranscripts(mappedTranscripts);

      // Load text chat threads
      const threadsResponse = await agentChatService.getThreadsForUser(userId);
      // Flatten the response since getThreadsForUser returns { today: [], past: [] }
      const allThreads = [...threadsResponse.today, ...threadsResponse.past];
      // Map to ensure types match
      const mappedThreads: ChatThread[] = allThreads.map(t => ({
        id: t.id,
        title: t.title,
        created_at: t.created_at,
        updated_at: t.updated_at,
        message_count: undefined // Message count might not be available in thread list
      }));
      setChatThreads(mappedThreads);
    } catch (error) {
      console.error("Error loading history:", error);
      toast({
        title: "Error",
        description: "Failed to load conversation history",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteTranscript = async (id: string) => {
    if (!confirm("Delete this call transcript?")) return;

    const success = await liveCallTranscriptService.deleteTranscript(id);
    if (success) {
      setLiveTranscripts((prev) => prev.filter((t) => t.id !== id));
      toast({ title: "Success", description: "Transcript deleted" });
    } else {
      toast({
        title: "Error",
        description: "Failed to delete transcript",
        variant: "destructive",
      });
    }
  };

  const handleDeleteThread = async (id: string) => {
    if (!confirm("Delete this chat thread?")) return;

    const success = await agentChatService.deleteThread(id, userId);
    if (success === undefined) { 
       // void return type means success if no error thrown
       setChatThreads((prev) => prev.filter((t) => t.id !== id));
       toast({ title: "Success", description: "Thread deleted" });
    }
  };

  const startEditingTranscript = (transcript: LiveCallTranscript) => {
    setEditingId(transcript.id);
    setEditTitle(transcript.title);
  };

  const startEditingThread = (thread: ChatThread) => {
    setEditingId(thread.id);
    setEditTitle(thread.title || "Untitled Chat");
  };

  const saveTranscriptTitle = async () => {
    if (!editingId || !editTitle.trim()) return;

    const success = await liveCallTranscriptService.renameTranscript(editingId, editTitle.trim());
    if (success) {
      setLiveTranscripts((prev) =>
        prev.map((t) => (t.id === editingId ? { ...t, title: editTitle.trim() } : t))
      );
      setEditingId(null);
      toast({ title: "Success", description: "Title updated" });
    } else {
      toast({
        title: "Error",
        description: "Failed to update title",
        variant: "destructive",
      });
    }
  };

  const saveThreadTitle = async () => {
    if (!editingId || !editTitle.trim()) return;

    try {
      await agentChatService.updateThreadTitle({ 
        threadId: editingId, 
        userId, 
        title: editTitle.trim() 
      });
      
      setChatThreads((prev) =>
        prev.map((t) => (t.id === editingId ? { ...t, title: editTitle.trim() } : t))
      );
      setEditingId(null);
      toast({ title: "Success", description: "Title updated" });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update title",
        variant: "destructive",
      });
    }
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditTitle("");
  };

  const viewTranscript = (transcript: LiveCallTranscript) => {
    setSelectedTranscript(transcript);
    if (onSelectTranscript) {
      onSelectTranscript(transcript);
    }
  };

  const viewThread = async (thread: ChatThread) => {
    try {
      const messages = await agentChatService.getMessages({ threadId: thread.id });
      // Map service messages to local ChatMessage type if needed
      const mappedMessages: ChatMessage[] = messages.map(m => ({
        id: m.id,
        role: m.role as "user" | "assistant" | "system",
        content: m.content,
        created_at: m.created_at
      }));
      setSelectedThread({ thread, messages: mappedMessages });
    } catch (error) {
      console.error("Error loading thread messages:", error);
      toast({
        title: "Error",
        description: "Failed to load chat messages",
        variant: "destructive",
      });
    }
  };

  const formatDuration = (seconds: number) => {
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
    });
  };

  const formatTime = (dateString: string | null) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    return date.toLocaleTimeString(undefined, {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <p className="text-muted-foreground">Loading history...</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Tabs defaultValue="text-chat" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="text-chat" className="gap-2">
            <MessageSquare className="h-4 w-4" />
            Text Chats ({chatThreads.length})
          </TabsTrigger>
          <TabsTrigger value="voice-calls" className="gap-2">
            <Phone className="h-4 w-4" />
            Voice Calls ({liveTranscripts.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="text-chat" className="space-y-2 mt-4">
          {chatThreads.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">No text chat history yet</p>
          ) : (
            <ScrollArea className="h-[400px]">
              <div className="space-y-2 pr-4">
                {chatThreads.map((thread) => (
                  <div
                    key={thread.id}
                    className="border rounded-lg p-4 hover:bg-accent/50 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      {editingId === thread.id ? (
                        <div className="flex-1 flex items-center gap-2">
                          <Input
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            className="h-8"
                            autoFocus
                            onKeyDown={(e) => {
                              if (e.key === "Enter") saveThreadTitle();
                              if (e.key === "Escape") cancelEditing();
                            }}
                          />
                          <Button size="sm" variant="ghost" onClick={saveThreadTitle}>
                            <Check className="h-4 w-4" />
                          </Button>
                          <Button size="sm" variant="ghost" onClick={cancelEditing}>
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ) : (
                        <>
                          <button
                            onClick={() => viewThread(thread)}
                            className="flex-1 text-left hover:underline"
                          >
                            <h3 className="font-semibold text-sm line-clamp-1">
                              {thread.title || "Untitled Chat"}
                            </h3>
                          </button>
                          <div className="flex gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => startEditingThread(thread)}
                            >
                              <Edit2 className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleDeleteThread(thread.id)}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </>
                      )}
                    </div>

                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {formatDate(thread.created_at)}
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatTime(thread.created_at)}
                      </div>
                      {thread.message_count && (
                        <Badge variant="secondary" className="text-xs">
                          {thread.message_count} messages
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}
        </TabsContent>

        <TabsContent value="voice-calls" className="space-y-2 mt-4">
          {liveTranscripts.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              No voice call transcripts yet
            </p>
          ) : (
            <ScrollArea className="h-[400px]">
              <div className="space-y-2 pr-4">
                {liveTranscripts.map((transcript) => (
                  <div
                    key={transcript.id}
                    className="border rounded-lg p-4 hover:bg-accent/50 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      {editingId === transcript.id ? (
                        <div className="flex-1 flex items-center gap-2">
                          <Input
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            className="h-8"
                            autoFocus
                            onKeyDown={(e) => {
                              if (e.key === "Enter") saveTranscriptTitle();
                              if (e.key === "Escape") cancelEditing();
                            }}
                          />
                          <Button size="sm" variant="ghost" onClick={saveTranscriptTitle}>
                            <Check className="h-4 w-4" />
                          </Button>
                          <Button size="sm" variant="ghost" onClick={cancelEditing}>
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ) : (
                        <>
                          <button
                            onClick={() => viewTranscript(transcript)}
                            className="flex-1 text-left hover:underline"
                          >
                            <h3 className="font-semibold text-sm line-clamp-1">
                              {transcript.title}
                            </h3>
                          </button>
                          <div className="flex gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => startEditingTranscript(transcript)}
                            >
                              <Edit2 className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleDeleteTranscript(transcript.id)}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </>
                      )}
                    </div>

                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatDuration(transcript.duration_seconds)}
                      </div>
                      <div className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {formatDate(transcript.created_at)}
                      </div>
                      <Badge variant="secondary" className="text-xs">
                        {transcript.message_count} messages
                      </Badge>
                      {transcript.language && (
                        <Badge variant="outline" className="text-xs uppercase">
                          {transcript.language}
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}
        </TabsContent>
      </Tabs>

      {/* Voice Call Transcript Viewer Dialog */}
      {selectedTranscript && (
        <Dialog open={!!selectedTranscript} onOpenChange={() => setSelectedTranscript(null)}>
          <DialogContent className="max-w-2xl max-h-[80vh]">
            <DialogHeader>
              <DialogTitle>{selectedTranscript.title}</DialogTitle>
              <DialogDescription>
                {formatDate(selectedTranscript.created_at)} •{" "}
                {formatDuration(selectedTranscript.duration_seconds)} •{" "}
                {selectedTranscript.message_count} messages
              </DialogDescription>
            </DialogHeader>
            <ScrollArea className="h-[500px] pr-4">
              <div className="space-y-4">
                {selectedTranscript.transcript.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`p-3 rounded-lg ${
                      msg.role === "user"
                        ? "bg-primary/10 ml-8"
                        : "bg-muted mr-8"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold text-sm">
                        {msg.role === "user" ? "You" : "AI Coach"}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {formatTime(msg.timestamp)}
                      </span>
                    </div>
                    <p className="text-sm">{msg.content}</p>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </DialogContent>
        </Dialog>
      )}

      {/* Text Chat Thread Viewer Dialog */}
      {selectedThread && (
        <Dialog open={!!selectedThread} onOpenChange={() => setSelectedThread(null)}>
          <DialogContent className="max-w-2xl max-h-[80vh]">
            <DialogHeader>
              <DialogTitle>{selectedThread.thread.title || "Untitled Chat"}</DialogTitle>
              <DialogDescription>
                {formatDate(selectedThread.thread.created_at)} •{" "}
                {selectedThread.messages.length} messages
              </DialogDescription>
            </DialogHeader>
            <ScrollArea className="h-[500px] pr-4">
              <div className="space-y-4">
                {selectedThread.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`p-3 rounded-lg ${
                      msg.role === "user"
                        ? "bg-primary/10 ml-8"
                        : "bg-muted mr-8"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold text-sm">
                        {msg.role === "user" ? "You" : "AI Coach"}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {formatTime(msg.created_at)}
                      </span>
                    </div>
                    <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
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