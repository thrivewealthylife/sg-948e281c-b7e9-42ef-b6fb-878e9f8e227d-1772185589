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
import { Trash2, Phone, MessageSquare, Clock, Calendar, Edit2, Check, X, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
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

  // Debug: Log userId changes
  useEffect(() => {
    console.log("[TranscriptHistoryPanel] userId prop changed:", userId);
    console.log("[TranscriptHistoryPanel] isOpen:", isOpen);
  }, [userId, isOpen]);

  useEffect(() => {
    if (!userId) {
      console.log("[TranscriptHistoryPanel] ⚠️ No userId provided, skipping history load");
      setLoading(false);
      return;
    }

    if (userId && isOpen) {
      console.log("[TranscriptHistoryPanel] 🔄 Panel opened/userId changed, loading history...");
      console.log("[TranscriptHistoryPanel] Current userId:", userId);
      loadHistory();
    }
  }, [userId, isOpen]);

  const loadHistory = async () => {
    setLoading(true);
    try {
      console.log("[TranscriptHistoryPanel] 📡 Fetching sessions for user:", userId);
      
      const response = await agentChatService.getThreadsForUser(userId);
      
      console.log("[TranscriptHistoryPanel] ✅ API Response received:", {
        todayCount: response.today.length,
        pastCount: response.past.length,
        todaySample: response.today.slice(0, 2),
        pastSample: response.past.slice(0, 2)
      });

      // Separate by session type AND time period
      const todayText = response.today.filter(s => s.session_type === "text");
      const todayVoice = response.today.filter(s => s.session_type === "voice");
      const pastText = response.past.filter(s => s.session_type === "text");
      const pastVoice = response.past.filter(s => s.session_type === "voice");

      console.log("[TranscriptHistoryPanel] 📊 Categorized sessions:", {
        todayText: todayText.length,
        todayVoice: todayVoice.length,
        pastText: pastText.length,
        pastVoice: pastVoice.length,
        todayTextSample: todayText[0],
        todayVoiceSample: todayVoice[0]
      });

      setSessions({
        todayText,
        todayVoice,
        pastText,
        pastVoice,
      });

      console.log("[TranscriptHistoryPanel] ✅ State updated successfully");

    } catch (error) {
      console.error("[TranscriptHistoryPanel] ❌ Error loading history:", error);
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
      console.log("[TranscriptHistoryPanel] Loaded messages:", messages.length);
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

  // Not logged in state
  if (!userId) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-center">
        <AlertCircle className="h-12 w-12 text-muted-foreground mb-4" />
        <h3 className="text-lg font-semibold mb-2">Not Logged In</h3>
        <p className="text-sm text-muted-foreground max-w-sm">
          Please log in to view your chat history. Your conversations will appear here once you're authenticated.
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <p className="text-muted-foreground">Loading history...</p>
      </div>
    );
  }

  const renderSessionList = (todayList: TwlAiSession[], pastList: TwlAiSession[]) => (
    <div className="space-y-6">
      {todayList.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-muted-foreground mb-3 px-2">
            Today ({todayList.length})
          </h3>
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
          <h3 className="text-sm font-semibold text-muted-foreground mb-3 px-2">
            Past ({pastList.length})
          </h3>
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
        <div className="text-center py-12">
          <p className="text-muted-foreground text-sm">No sessions yet</p>
          <p className="text-muted-foreground text-xs mt-1">Start a conversation to see it here</p>
        </div>
      )}
    </div>
  );

  const totalSessions = sessions.todayText.length + sessions.todayVoice.length + sessions.pastText.length + sessions.pastVoice.length;

  return (
    <div className="h-full flex flex-col">
      <div className="p-4 border-b">
        <h2 className="text-lg font-semibold">Chat History</h2>
        <p className="text-xs text-muted-foreground mt-1">
          {totalSessions} total sessions
        </p>
      </div>
      
      <Tabs defaultValue="text" className="flex-1 flex flex-col">
        <div className="px-4 pt-4">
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
        </div>

        <TabsContent value="text" className="flex-1 mt-4 px-4">
          <ScrollArea className="h-[calc(100vh-250px)]">
            {renderSessionList(sessions.todayText, sessions.pastText)}
          </ScrollArea>
        </TabsContent>

        <TabsContent value="voice" className="flex-1 mt-4 px-4">
          <ScrollArea className="h-[calc(100vh-250px)]">
            {renderSessionList(sessions.todayVoice, sessions.pastVoice)}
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
        <Badge variant="outline" className="ml-auto">
          {session.session_type === 'voice' ? <Phone className="h-3 w-3 mr-1" /> : <MessageSquare className="h-3 w-3 mr-1" />}
          {session.session_type}
        </Badge>
      </div>
    </div>
  );
}