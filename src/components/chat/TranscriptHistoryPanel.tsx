import { useState, useEffect } from "react";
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
import type { TwlAiSession, TwlAiMessage } from "@/types/aiCoach";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";

interface TranscriptHistoryPanelProps {
  userId: string;
  onSelectSession?: (session: TwlAiSession) => void;
  isOpen?: boolean;
}

export function TranscriptHistoryPanel({ userId, onSelectSession, isOpen = true }: TranscriptHistoryPanelProps) {
  const [sessions, setSessions] = useState<{ text: TwlAiSession[], voice: TwlAiSession[] }>({ text: [], voice: [] });
  const [selectedSession, setSelectedSession] = useState<{ session: TwlAiSession; messages: TwlAiMessage[] } | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [isOpenState, setIsOpenState] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (userId) {
      loadHistory();
    }
  }, [userId]);

  // Reload history when component becomes visible
  useEffect(() => {
    if (userId && isOpen) {
      loadHistory();
    }
  }, [userId, isOpen]);

  const loadHistory = async () => {
    setLoading(true);
    try {
      // Load all unified sessions
      const response = await agentChatService.getThreadsForUser(userId);
      const allSessions = [...response.today, ...response.past];

      // Sort by newest first
      allSessions.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

      // Separate into tabs - use UTC for comparison since database timestamps are in UTC
      const now = new Date();
      const todayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

      const today: TwlAiSession[] = [];
      const past: TwlAiSession[] = [];

      allSessions.forEach((session) => {
        const sessionDate = new Date(session.created_at);
        if (sessionDate >= todayStart) {
          today.push(session);
        } else {
          past.push(session);
        }
      });

      setSessions({
        text: allSessions.filter(s => s.session_type === "text"),
        voice: allSessions.filter(s => s.session_type === "voice"),
      });

    } catch (error) {
      console.error("Error loading history:", error);
      toast({
        title: "Error",
        description: "Failed to load history",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteSession = async (id: string) => {
    if (!confirm("Delete this session?")) return;

    try {
      await agentChatService.deleteThread(id, userId);
      
      setSessions(prev => ({
        text: prev.text.filter(s => s.id !== id),
        voice: prev.voice.filter(s => s.id !== id),
      }));
      
      toast({ title: "Success", description: "Session deleted" });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete session",
        variant: "destructive",
      });
    }
  };

  const startEditing = (session: TwlAiSession) => {
    setEditingId(session.id);
    setEditTitle(session.title || "Untitled Session");
  };

  const saveTitle = async () => {
    if (!editingId || !editTitle.trim()) return;

    try {
      await agentChatService.updateThreadTitle({ 
        sessionId: editingId, 
        userId, 
        title: editTitle.trim() 
      });
      
      setSessions(prev => ({
        text: prev.text.map(s => s.id === editingId ? { ...s, title: editTitle.trim() } : s),
        voice: prev.voice.map(s => s.id === editingId ? { ...s, title: editTitle.trim() } : s),
      }));
      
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

  const viewSession = async (session: TwlAiSession) => {
    // If onSelectSession provided, parent handles navigation (e.g. load into chat)
    if (onSelectSession) {
      onSelectSession(session);
      return;
    }

    // Otherwise show details dialog
    try {
      const messages = await agentChatService.getMessages({ sessionId: session.id });
      setSelectedSession({ session, messages });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load messages",
        variant: "destructive",
      });
    }
  };

  const formatDuration = (session: TwlAiSession) => {
    if (!session.ended_at) return "Ongoing";
    const start = new Date(session.created_at).getTime();
    const end = new Date(session.ended_at).getTime();
    const seconds = Math.floor((end - start) / 1000);
    
    if (seconds < 60) return `${seconds}s`;
    const mins = Math.floor(seconds / 60);
    return `${mins}m ${seconds % 60}s`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit"
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <p className="text-muted-foreground">Loading history...</p>
      </div>
    );
  }

  const renderSessionList = (list: TwlAiSession[], icon: any) => (
    <div className="space-y-2 pr-4">
      {list.length === 0 ? (
        <p className="text-center text-muted-foreground py-8">No history yet</p>
      ) : (
        list.map((session) => (
          <div
            key={session.id}
            className="border rounded-lg p-4 hover:bg-accent/50 transition-colors"
          >
            <div className="flex items-start justify-between gap-2 mb-2">
              {editingId === session.id ? (
                <div className="flex-1 flex items-center gap-2">
                  <Input
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="h-8"
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === "Enter") saveTitle();
                      if (e.key === "Escape") cancelEditing();
                    }}
                  />
                  <Button size="sm" variant="ghost" onClick={saveTitle}>
                    <Check className="h-4 w-4" />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={cancelEditing}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <>
                  <button
                    onClick={() => viewSession(session)}
                    className="flex-1 text-left hover:underline"
                  >
                    <h3 className="font-semibold text-sm line-clamp-1">
                      {session.title || (session.session_type === 'voice' ? 'Voice Call' : 'New Chat')}
                    </h3>
                  </button>
                  <div className="flex gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => startEditing(session)}
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDeleteSession(session.id)}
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
                {formatDate(session.created_at)}
              </div>
              {session.session_type === 'voice' && (
                <div className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {formatDuration(session)}
                </div>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  );

  return (
    <div className="space-y-4">
      <Tabs defaultValue="text" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="text" className="gap-2">
            <MessageSquare className="h-4 w-4" />
            Text Chats ({sessions.text.length})
          </TabsTrigger>
          <TabsTrigger value="voice" className="gap-2">
            <Phone className="h-4 w-4" />
            Voice Calls ({sessions.voice.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="text" className="space-y-2 mt-4">
          <ScrollArea className="h-[400px]">
            {renderSessionList(sessions.text, MessageSquare)}
          </ScrollArea>
        </TabsContent>

        <TabsContent value="voice" className="space-y-2 mt-4">
          <ScrollArea className="h-[400px]">
            {renderSessionList(sessions.voice, Phone)}
          </ScrollArea>
        </TabsContent>
      </Tabs>

      {/* Session Viewer Dialog (if not handled by parent) */}
      {selectedSession && (
        <Dialog open={!!selectedSession} onOpenChange={() => setSelectedSession(null)}>
          <DialogContent className="max-w-2xl max-h-[80vh]">
            <DialogHeader>
              <VisuallyHidden>
                <DialogTitle>{selectedSession.session.title || "Session Details"}</DialogTitle>
              </VisuallyHidden>
              <DialogDescription>
                {formatDate(selectedSession.session.created_at)}
              </DialogDescription>
            </DialogHeader>
            <ScrollArea className="h-[500px] pr-4">
              <div className="space-y-4">
                {selectedSession.messages.map((msg) => (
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
                        {new Date(msg.created_at).toLocaleTimeString()}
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