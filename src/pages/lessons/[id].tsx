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
import { Label } from "@/components/ui/label";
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
  Pause,
  Eye,
  Target,
  FileText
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
  const [activeTab, setActiveTab] = useState<"preview" | "course" | "practice" | "journaling">("preview");
  
  // Video state
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  
  // Tasks state
  const [taskStates, setTaskStates] = useState<Record<string, boolean>>({});
  
  // Journal state
  const [journalEntry, setJournalEntry] = useState("");
  const [savingJournal, setSavingJournal] = useState(false);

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

  // Journal handlers
  const handleSaveJournal = async () => {
    if (!journalEntry.trim()) {
      toast({
        title: "Empty entry",
        description: "Please write something before saving",
        variant: "destructive"
      });
      return;
    }

    setSavingJournal(true);
    // TODO: Implement journal saving logic with backend
    setTimeout(() => {
      setSavingJournal(false);
      toast({
        title: "Journal saved",
        description: "Your reflection has been saved successfully"
      });
    }, 1000);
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

        {/* Lesson Title and Meta */}
        <div className="px-4 md:px-6 mb-6">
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
        <div className="px-4 md:px-6 pb-8">
          <Tabs value={activeTab} onValueChange={v => setActiveTab(v as typeof activeTab)} className="space-y-6">
            <TabsList className="grid grid-cols-4 md:w-full">
              <TabsTrigger value="preview" className="flex items-center gap-2">
                <Eye className="w-4 h-4" />
                <span className="hidden sm:inline">Preview</span>
              </TabsTrigger>
              <TabsTrigger value="course" className="flex items-center gap-2">
                <Play className="w-4 h-4" />
                <span className="hidden sm:inline">Course</span>
              </TabsTrigger>
              <TabsTrigger value="practice" className="flex items-center gap-2">
                <Target className="w-4 h-4" />
                <span className="hidden sm:inline">Practice</span>
              </TabsTrigger>
              <TabsTrigger value="journaling" className="flex items-center gap-2">
                <FileText className="w-4 h-4" />
                <span className="hidden sm:inline">Journal</span>
              </TabsTrigger>
            </TabsList>

            {/* Course Preview Tab */}
            <TabsContent value="preview">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Course Preview</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {loading ? (
                    <div className="space-y-2">
                      <div className="h-4 bg-muted rounded w-5/6 animate-pulse" />
                      <div className="h-4 bg-muted rounded w-4/6 animate-pulse" />
                      <div className="h-4 bg-muted rounded w-3/6 animate-pulse" />
                    </div>
                  ) : (
                    <>
                      <div className="prose prose-sm dark:prose-invert max-w-none">
                        <p className="leading-relaxed">
                          {lesson?.content || "Welcome to this lesson. Get ready to learn and practice the concepts that will transform your mindset and life."}
                        </p>
                      </div>
                      
                      <div className="pt-4 border-t">
                        <h4 className="font-semibold mb-3 flex items-center gap-2">
                          <BookOpen className="w-4 h-4" />
                          What you'll learn
                        </h4>
                        <ul className="space-y-2 text-sm text-muted-foreground">
                          <li className="flex items-start gap-2">
                            <CheckCircle2 className="w-4 h-4 text-brand-primary mt-0.5 flex-shrink-0" />
                            <span>Core concepts and foundational understanding</span>
                          </li>
                          <li className="flex items-start gap-2">
                            <CheckCircle2 className="w-4 h-4 text-brand-primary mt-0.5 flex-shrink-0" />
                            <span>Practical exercises to apply what you learn</span>
                          </li>
                          <li className="flex items-start gap-2">
                            <CheckCircle2 className="w-4 h-4 text-brand-primary mt-0.5 flex-shrink-0" />
                            <span>Reflection prompts for deeper integration</span>
                          </li>
                        </ul>
                      </div>

                      <div className="flex items-center gap-3 pt-4">
                        <Button onClick={() => setActiveTab("course")} className="gap-2">
                          <Play className="w-4 h-4" />
                          Start Lesson
                        </Button>
                        {totalTasks > 0 && (
                          <Badge variant="outline" className="gap-1">
                            <Target className="w-3 h-3" />
                            {totalTasks} {totalTasks === 1 ? 'Task' : 'Tasks'}
                          </Badge>
                        )}
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Course Content Tab */}
            <TabsContent value="course" className="space-y-6">
              {/* Video Player */}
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
            </TabsContent>

            {/* Practice Tab */}
            <TabsContent value="practice">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">Practice Tasks</CardTitle>
                    {totalTasks > 0 && (
                      <span className="text-sm text-muted-foreground">
                        {completedTasks}/{totalTasks} Completed
                      </span>
                    )}
                  </div>
                  {totalTasks > 0 && (
                    <Progress value={taskProgress} className="mt-2" />
                  )}
                </CardHeader>
                <CardContent className="space-y-4">
                  {totalTasks === 0 ? (
                    <div className="text-center py-12 text-muted-foreground">
                      <Target className="w-12 h-12 mx-auto mb-3 opacity-50" />
                      <p>No practice tasks for this lesson yet.</p>
                      <p className="text-sm mt-1">Check back later for exercises!</p>
                    </div>
                  ) : (
                    lesson?.tasks?.map((task) => (
                      <div
                        key={task.id}
                        className={cn(
                          "flex items-start gap-3 p-4 rounded-lg border-2 transition-all",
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
                    ))
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Journaling Tab */}
            <TabsContent value="journaling">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Reflection Journal</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {lesson?.journal_prompt ? (
                    <>
                      <div className="p-4 bg-brand-primary/5 border border-brand-primary/20 rounded-lg">
                        <p className="text-sm font-medium text-brand-primary mb-1">Journal Prompt</p>
                        <p className="text-sm leading-relaxed">{lesson.journal_prompt}</p>
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="journal-entry">Your Reflection</Label>
                        <Textarea
                          id="journal-entry"
                          placeholder="Take a moment to reflect... Write your thoughts, insights, and realizations here."
                          className="min-h-[200px] resize-none"
                          value={journalEntry}
                          onChange={(e) => setJournalEntry(e.target.value)}
                        />
                      </div>

                      <div className="flex items-center gap-3">
                        <Button 
                          onClick={handleSaveJournal}
                          disabled={savingJournal || !journalEntry.trim()}
                          className="gap-2"
                        >
                          {savingJournal ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              Saving...
                            </>
                          ) : (
                            <>
                              <FileText className="w-4 h-4" />
                              Save Entry
                            </>
                          )}
                        </Button>
                        {journalEntry.trim() && (
                          <span className="text-xs text-muted-foreground">
                            {journalEntry.trim().split(/\s+/).length} words
                          </span>
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="text-center py-12 text-muted-foreground">
                      <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
                      <p>No journal prompt for this lesson.</p>
                      <p className="text-sm mt-1">Feel free to write your own reflections!</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </AppLayout>
  );
}
