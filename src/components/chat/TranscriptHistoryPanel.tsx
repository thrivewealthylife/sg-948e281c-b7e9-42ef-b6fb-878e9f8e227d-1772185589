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

interface TranscriptHistoryPanelProps {
  userId: string;
  onSelectSession?: (session: TwlAiSession) => void;
  isOpen?: boolean;
}

export function TranscriptHistoryPanel({ userId, onSelectSession, isOpen = true }: TranscriptHistoryPanelProps) {
  const [sessions, setSessions] = useState<{ 
    todayText: TwlAiSession[], 
    todayVoice: TwlAiSession[],
    pastText: TwlAiSession[], 
    pastVoice: TwlAiSession[] 
  }>({ todayText: [], todayVoice: [], pastText: [], pastVoice: [] });
  const [selectedSession, setSelectedSession] = useState<{ session: TwlAiSession; messages: TwlAiMessage[] } | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    if (userId) {
      loadHistory();
    }
  }, [userId]);

  useEffect(() => {
    if (userId && isOpen) {
      console.log("[TranscriptHistoryPanel] Panel opened, reloading history...");
      loadHistory();
    }
  }, [userId, isOpen]);

  const loadHistory = async () => {
    setLoading(true);
    try {
      console.log("[TranscriptHistoryPanel] Loading sessions for user:", userId);
      
      const response = await agentChatService.getThreadsForUser(userId);
      
      console.log("[TranscriptHistoryPanel] Received sessions:", {
        todayCount: response.today.length,
        pastCount: response.past.length
      });

      // Separate by session type AND time period
      setSessions({
        todayText: response.today.filter(s => s.session_type === "text"),
        todayVoice: response.today.filter(s => s.session_type === "voice"),
        pastText: response.past.filter(s => s.session_type === "text"),
        pastVoice: response.past.filter(s => s.session_type === "voice"),
      });

    } catch (error) {
      console.error("[TranscriptHistoryPanel] Error loading history:", error);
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
        todayText: prev.todayText.filter(s => s.id !== id),
        todayVoice: prev.todayVoice.filter(s => s.id !== id),
        pastText: prev.pastText.filter(s => s.id !== id),
        pastVoice: prev.pastVoice.filter(s => s.id !== id),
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
        todayText: prev.todayText.map(s => s.id === editingId ? { ...s, title: editTitle.trim() } : s),
        todayVoice: prev.todayVoice.map(s => s.id === editingId ? { ...s, title: editTitle.trim() } : s),
        pastText: prev.pastText.map(s => s.id === editingId ? { ...s, title: editTitle.trim() } : s),
        pastVoice: prev.pastVoice.map(s => s.id === editingId ? { ...s, title: editTitle.trim() } : s),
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
    if (onSelectSession) {
      console.log("[TranscriptHistoryPanel] Selecting session:", session.id);
      onSelectSession(session);
      return;
    }

    try {
      console.log("[TranscriptHistoryPanel] Loading messages for session:", session.id);
      const messages = await agentChatService.getMessages({ sessionId: session.id });
      console.log("[TranscriptHistoryPanel] Loaded messages:", messages.length, messages);
      setSelectedSession({ session, messages });
    } catch (error) {
      console.error("[TranscriptHistoryPanel] Error loading messages:", error);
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

  const renderSessionList = (todayList: TwlAiSession[], pastList: TwlAiSession[], icon: any) => (
    <div className="space-y-4 pr-4">
      {todayList.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-muted-foreground mb-2 px-2">Today</h3>
          <div className="space-y-2">
            {todayList.map((session) => (
              <SessionCard
                key={session.id}
                session={session}
                editingId={editingId}
                editTitle={editTitle}
                setEditTitle={setEditTitle}
                saveTitle={saveTitle}
                cancelEditing={cancelEditing}
                startEditing={startEditing}
                viewSession={viewSession}
                handleDeleteSession={handleDeleteSession}
                formatDate={formatDate}
                formatDuration={formatDuration}
              />
            ))}
          </div>
        </div>
      )}

      {pastList.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-muted-foreground mb-2 px-2">Past</h3>
          <div className="space-y-2">
            {pastList.map((session) => (
              <SessionCard
                key={session.id}
                session={session}
                editingId={editingId}
                editTitle={editTitle}
                setEditTitle={setEditTitle}
                saveTitle={saveTitle}
                cancelEditing={cancelEditing}
                startEditing={startEditing}
                viewSession={viewSession}
                handleDeleteSession={handleDeleteSession}
                formatDate={formatDate}
                formatDuration={formatDuration}
              />
            ))}
          </div>
        </div>
      )}

      {todayList.length === 0 && pastList.length === 0 && (
        <p className="text-center text-muted-foreground py-8">No history yet</p>
      )}
    </div>
  );

  return (
    <div className="space-y-4 p-4">
      <h2 className="text-lg font-semibold">Chat History</h2>
      
      <Tabs defaultValue="text" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="text" className="gap-2">
            <MessageSquare className="h-4 w-4" />
            Text ({sessions.todayText.length + sessions.pastText.length})
          </TabsTrigger>
          <TabsTrigger value="voice" className="gap-2">
            <Phone className="h-4 w-4" />
            Voice ({sessions.todayVoice.length + sessions.pastVoice.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="text" className="space-y-2 mt-4">
          <ScrollArea className="h-[400px]">
            {renderSessionList(sessions.todayText, sessions.pastText, MessageSquare)}
          </ScrollArea>
        </TabsContent>

        <TabsContent value="voice" className="space-y-2 mt-4">
          <ScrollArea className="h-[400px]">
            {renderSessionList(sessions.todayVoice, sessions.pastVoice, Phone)}
          </ScrollArea>
        </TabsContent>
      </Tabs>

      {selectedSession && (
        <Dialog open={!!selectedSession} onOpenChange={() => setSelectedSession(null)}>
          <DialogContent className="max-w-2xl max-h-[80vh]">
            <DialogHeader>
              <DialogTitle>{selectedSession.session.title || "Session Details"}</DialogTitle>
              <DialogDescription>
                {formatDate(selectedSession.session.created_at)}
              </DialogDescription>
            </DialogHeader>
            <ScrollArea className="h-[500px] pr-4">
              <div className="space-y-4">
                {selectedSession.messages.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">No messages in this session</p>
                ) : (
                  selectedSession.messages.map((msg) => (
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
                      <p className="text-sm whitespace-pre-wrap">{msg.content || "(empty message)"}</p>
                    </div>
                  ))
                )}
              </div>
            </ScrollArea>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

function SessionCard({
  session,
  editingId,
  editTitle,
  setEditTitle,
  saveTitle,
  cancelEditing,
  startEditing,
  viewSession,
  handleDeleteSession,
  formatDate,
  formatDuration,
}: {
  session: TwlAiSession;
  editingId: string | null;
  editTitle: string;
  setEditTitle: (title: string) => void;
  saveTitle: () => void;
  cancelEditing: () => void;
  startEditing: (session: TwlAiSession) => void;
  viewSession: (session: TwlAiSession) => void;
  handleDeleteSession: (id: string) => void;
  formatDate: (date: string) => string;
  formatDuration: (session: TwlAiSession) => string;
}) {
  return (
    <div className="border rounded-lg p-4 hover:bg-accent/50 transition-colors">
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
  );
}