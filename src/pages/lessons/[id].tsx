import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/router";
import { AppLayout } from "@/components/AppLayout";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { courseService, type CourseLessonWithProgress, type LessonTask } from "@/services/courseService";
import { noemAiService, type UserContext, type NoemAiResponse, type ChatMessage } from "@/services/noemAiService";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { 
  ChevronLeft, 
  CheckCircle2, 
  Circle, 
  Send, 
  Loader2,
  BookOpen,
  MessageSquare,
  Play,
  Pause
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export default function LessonDetailPage() {
  const router = useRouter();
  const lessonId = typeof router.query.id === "string" ? router.query.id : "";
  const { user } = useAuth();
  const { toast } = useToast();
  
  const videoRef = useRef<HTMLVideoElement>(null);
  
  const [loading, setLoading] = useState(true);
  const [lesson, setLesson] = useState<CourseLessonWithProgress | null>(null);
  const [activeTab, setActiveTab] = useState<"lesson" | "ai">("lesson");
  
  // Video state
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  
  // Tasks state
  const [taskStates, setTaskStates] = useState<Record<string, boolean>>({});
  
  // AI Chat state
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);

  // Load lesson data
  useEffect(() => {
    let mounted = true;
    const load = async () => {
      if (!lessonId) return;
      try {
        setLoading(true);
        const data = await courseService.getLessonById(lessonId);
        if (!mounted) return;
        
        if (data) {
          setLesson(data);
          
          // Initialize task states
          const states: Record<string, boolean> = {};
          (data.tasks || []).forEach(task => {
            states[task.id] = false;
          });
          setTaskStates(states);
          
          // Resume video position if available
          if (data.progress?.last_watched_position && videoRef.current) {
            videoRef.current.currentTime = data.progress.last_watched_position;
            setCurrentTime(data.progress.last_watched_position);
          }
        }
      } catch (err) {
        console.error("Failed to load lesson:", err);
        toast({
          title: "Error",
          description: "Failed to load lesson data",
          variant: "destructive"
        });
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [lessonId, toast]);

  // Save video progress periodically
  useEffect(() => {
    if (!lesson || !user || !videoRef.current) return;
    
    const interval = setInterval(() => {
      if (videoRef.current && videoRef.current.currentTime > 0) {
        courseService.updateLessonProgress(lesson.id, {
          lastWatchedPosition: videoRef.current.currentTime
        }).catch(err => console.error("Failed to save progress:", err));
      }
    }, 10000); // Save every 10 seconds
    
    return () => clearInterval(interval);
  }, [lesson, user]);

  // Video event handlers
  const handlePlay = () => setIsPlaying(true);
  const handlePause = () => setIsPlaying(false);
  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
    }
  };

  // Task handlers
  const handleTaskToggle = async (taskId: string) => {
    const newState = !taskStates[taskId];
    setTaskStates(prev => ({ ...prev, [taskId]: newState }));
    
    if (user && lesson) {
      const completedCount = Object.values({ ...taskStates, [taskId]: newState }).filter(Boolean).length;
      const totalTasks = lesson.tasks?.length || 0;
      
      try {
        await courseService.updateLessonProgress(lesson.id, {
          completedTasks: completedCount,
          totalTasks,
          completed: completedCount === totalTasks
        });
      } catch (err) {
        console.error("Failed to update task progress:", err);
      }
    }
  };

  // AI Chat handlers
  const handleSendMessage = async () => {
    if (!chatInput.trim() || chatLoading || !lesson || !user) return;
    
    const userMessage: ChatMessage = {
      role: "user",
      content: chatInput.trim(),
      timestamp: new Date().toISOString()
    };
    
    setChatMessages(prev => [...prev, userMessage]);
    setChatInput("");
    setChatLoading(true);
    
    try {
      const lessonContextString = `You are TWL AI, helping a user understand a lesson titled "${lesson.title}". ${lesson.description ? `Lesson description: ${lesson.description}` : ""} ${lesson.content ? `Lesson content: ${lesson.content}` : ""}`;
      
      const userContext: UserContext = {
        userId: user.id,
        userName: user.user_metadata.full_name || "Valued Member",
      };

      const response: NoemAiResponse = await noemAiService.sendMessage(
        userMessage.content,
        userContext,
        chatMessages,
        {
          tags: { lesson_context: lessonContextString }
        }
      );
      
      const assistantMessage: ChatMessage = {
        role: "assistant",
        content: response.message,
        timestamp: new Date().toISOString()
      };
      
      setChatMessages(prev => [...prev, assistantMessage]);
    } catch (err) {
      console.error("AI chat error:", err);
      toast({
        title: "Error",
        description: "Failed to get AI response. Please try again.",
        variant: "destructive"
      });
    } finally {
      setChatLoading(false);
    }
  };

  const completedTasks = Object.values(taskStates).filter(Boolean).length;
  const totalTasks = lesson?.tasks?.length || 0;
  const taskProgress = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;

  return (
    <AppLayout>
      <div className="max-w-5xl mx-auto">
        {/* Back Navigation */}
        <div className="px-4 md:px-6 py-4">
          <button
            onClick={() => router.back()}
            className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground"
          >
            <ChevronLeft className="w-4 h-4 mr-1" />
            Back to Course
          </button>
        </div>

        {/* Video Player */}
        <div className="px-0 md:px-6">
          <Card className="overflow-hidden border-2">
            <AspectRatio ratio={16 / 9}>
              {lesson?.video_url ? (
                <video
                  ref={videoRef}
                  src={lesson.video_url}
                  controls
                  playsInline
                  className="w-full h-full object-cover bg-black"
                  poster={lesson.cover_image || undefined}
                  onPlay={handlePlay}
                  onPause={handlePause}
                  onTimeUpdate={handleTimeUpdate}
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center">
                  {loading ? (
                    <Loader2 className="w-12 h-12 text-white animate-spin" />
                  ) : (
                    <div className="text-center text-white">
                      <Play className="w-16 h-16 mx-auto mb-3" />
                      <p>Video will be available soon</p>
                    </div>
                  )}
                </div>
              )}
            </AspectRatio>
          </Card>
        </div>

        {/* Lesson Title and Meta */}
        <div className="px-4 md:px-6 mt-6">
          {loading ? (
            <div className="space-y-2">
              <div className="h-8 w-48 bg-muted animate-pulse rounded" />
              <div className="h-4 w-32 bg-muted animate-pulse rounded" />
            </div>
          ) : (
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Badge variant="outline">Lesson</Badge>
                {lesson?.progress?.completed && (
                  <Badge variant="secondary" className="bg-green-500/10 text-green-700 dark:text-green-400">
                    <CheckCircle2 className="w-3 h-3 mr-1" />
                    Completed
                  </Badge>
                )}
              </div>
              <h1 className="text-2xl md:text-3xl font-bold">{lesson?.title || "Lesson"}</h1>
              {lesson?.description && (
                <p className="text-muted-foreground mt-2">{lesson.description}</p>
              )}
            </div>
          )}
        </div>

        {/* Tabs */}
        <div className="px-4 md:px-6 mt-8 pb-8">
          <Tabs value={activeTab} onValueChange={v => setActiveTab(v as typeof activeTab)} className="space-y-6">
            <TabsList className="grid grid-cols-2 md:w-[400px]">
              <TabsTrigger value="lesson" className="flex items-center gap-2">
                <BookOpen className="w-4 h-4" />
                Lesson
              </TabsTrigger>
              <TabsTrigger value="ai" className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4" />
                Ask TWL AI
              </TabsTrigger>
            </TabsList>

            {/* Lesson Tab */}
            <TabsContent value="lesson" className="space-y-6">
              {/* Lesson Content */}
              {lesson?.content && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Lesson Overview</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="prose prose-sm dark:prose-invert max-w-none">
                      <p className="leading-relaxed">{lesson.content}</p>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Tasks Section */}
              {totalTasks > 0 && (
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">Tasks</CardTitle>
                      <span className="text-sm text-muted-foreground">
                        {completedTasks}/{totalTasks} Completed
                      </span>
                    </div>
                    <Progress value={taskProgress} className="mt-2" />
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {lesson?.tasks?.map((task) => (
                      <div
                        key={task.id}
                        className={cn(
                          "flex items-start gap-3 p-3 rounded-lg border-2 transition-all",
                          taskStates[task.id] 
                            ? "bg-green-50 dark:bg-green-950/20 border-green-500/30" 
                            : "hover:bg-muted/50"
                        )}
                      >
                        <Checkbox
                          id={task.id}
                          checked={taskStates[task.id] || false}
                          onCheckedChange={() => handleTaskToggle(task.id)}
                          className="mt-0.5"
                        />
                        <div className="flex-1 min-w-0">
                          <label
                            htmlFor={task.id}
                            className={cn(
                              "font-medium text-sm cursor-pointer",
                              taskStates[task.id] && "line-through text-muted-foreground"
                            )}
                          >
                            {task.title}
                          </label>
                          {task.description && (
                            <p className="text-xs text-muted-foreground mt-1">
                              {task.description}
                            </p>
                          )}
                          {task.task_type && (
                            <Badge variant="outline" className="mt-2 text-xs">
                              {task.task_type}
                            </Badge>
                          )}
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}

              {/* Journal Prompt */}
              {lesson?.journal_prompt && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Journal Prompt</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-4">{lesson.journal_prompt}</p>
                    <Textarea
                      placeholder="Write your thoughts here..."
                      className="min-h-[120px]"
                    />
                    <Button className="mt-3">Save Journal Entry</Button>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            {/* AI Chat Tab */}
            <TabsContent value="ai">
              <Card className="h-[600px] flex flex-col">
                <CardHeader className="border-b">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <MessageSquare className="w-5 h-5" />
                    Ask TWL AI about this lesson
                  </CardTitle>
                  <p className="text-xs text-muted-foreground mt-1">
                    Get personalized insights and answers about "{lesson?.title || "this lesson"}"
                  </p>
                </CardHeader>
                
                {/* Messages */}
                <CardContent className="flex-1 overflow-y-auto p-4 space-y-4">
                  {chatMessages.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-center">
                      <div className="space-y-3">
                        <div className="w-16 h-16 mx-auto rounded-full bg-brand-primary/10 flex items-center justify-center">
                          <MessageSquare className="w-8 h-8 text-brand-primary" />
                        </div>
                        <div>
                          <h3 className="font-semibold mb-1">Ask me anything!</h3>
                          <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                            I'm here to help you understand this lesson better. Ask questions, request clarifications, or explore concepts deeper.
                          </p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <>
                      {chatMessages.map((msg, idx) => (
                        <div
                          key={idx}
                          className={cn(
                            "flex gap-3",
                            msg.role === "user" ? "justify-end" : "justify-start"
                          )}
                        >
                          <div
                            className={cn(
                              "max-w-[80%] rounded-lg p-3 text-sm",
                              msg.role === "user"
                                ? "bg-brand-primary text-white"
                                : "bg-muted"
                            )}
                          >
                            <p className="leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                            {msg.timestamp && (
                              <p className={cn(
                                "text-xs mt-1",
                                msg.role === "user" ? "text-white/70" : "text-muted-foreground"
                              )}>
                                {new Date(msg.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                      {chatLoading && (
                        <div className="flex gap-3 justify-start">
                          <div className="bg-muted rounded-lg p-3">
                            <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </CardContent>
                
                {/* Input */}
                <div className="border-t p-4">
                  <div className="flex gap-2">
                    <Input
                      placeholder="Ask a question about this lesson..."
                      value={chatInput}
                      onChange={e => setChatInput(e.target.value)}
                      onKeyDown={e => e.key === "Enter" && !e.shiftKey && handleSendMessage()}
                      disabled={chatLoading}
                      className="flex-1"
                    />
                    <Button
                      onClick={handleSendMessage}
                      disabled={chatLoading || !chatInput.trim()}
                      size="icon"
                    >
                      {chatLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                    </Button>
                  </div>
                </div>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </AppLayout>
  );
}
