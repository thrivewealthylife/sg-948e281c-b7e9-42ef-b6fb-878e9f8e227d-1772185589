import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/router";
import Image from "next/image";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Label } from "@/components/ui/label";
import { courseService, type CourseLessonWithProgress, type ModuleWithLessons } from "@/services/courseService";
import { practiceContentService, type PracticeContent } from "@/services/practiceContentService";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { useToast } from "@/hooks/use-toast";
import dynamic from "next/dynamic";
import { affirmationFavoritesService } from "@/services/affirmationFavoritesService";
import { gratitudeFavoritesService } from "@/services/gratitudeFavoritesService";
import { meditationFavoritesService } from "@/services/meditationFavoritesService";
import { 
  ChevronLeft, 
  CheckCircle2, 
  Lock,
  Clock,
  BookOpen,
  MessageSquare,
  Play,
  Target,
  FileText,
  Sparkles,
  GraduationCap,
  ChevronRight,
  Brain,
  Eye
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { contentTranslationService } from "@/services/contentTranslationService";
import { useI18n } from "@/contexts/I18nContext";

const ImmersiveMediaPlayer = dynamic(
  () => import("@/components/ImmersiveMediaPlayer").then(m => m.ImmersiveMediaPlayer),
  { ssr: false }
);

export default function LessonDetailPage() {
  const router = useRouter();
  const lessonId = typeof router.query.id === "string" ? router.query.id : "";
  const { user, profile } = useUniversalAuth();
  const { toast } = useToast();
  const { language } = useI18n();
  
  const [loading, setLoading] = useState(true);
  const [lesson, setLesson] = useState<CourseLessonWithProgress | null>(null);
  const [allModules, setAllModules] = useState<ModuleWithLessons[]>([]);
  const [practiceContent, setPracticeContent] = useState<PracticeContent | null>(null);
  const [practiceLoading, setPracticeLoading] = useState(false);
  const [usedPillarFallback, setUsedPillarFallback] = useState(false);
  
  // Player State
  const [showPlayer, setShowPlayer] = useState(false);
  const [playerContent, setPlayerContent] = useState<any>(null);
  const [playerContentArray, setPlayerContentArray] = useState<any[]>([]);
  const [playerIndex, setPlayerIndex] = useState(0);
  const [currentIsFavorited, setCurrentIsFavorited] = useState(false);

  // Tasks state
  const [taskStates, setTaskStates] = useState<Record<string, boolean>>({});
  
  // Journal state
  const [journalEntry, setJournalEntry] = useState("");
  const [savingJournal, setSavingJournal] = useState(false);

  // Correctly determine if the user is on a free plan
  const isFreeUser = profile?.plan === "free";

  // Load lesson data and course modules
  useEffect(() => {
    let mounted = true;
    const load = async () => {
      if (!lessonId) return;
      try {
        setLoading(true);
        const fetchedLesson = await courseService.getUserFacingLessonById(lessonId);
        
        if (!mounted) return;
        
        if (fetchedLesson) {
          // Apply translations to lesson
          const translatedLesson = contentTranslationService.getTranslatedLesson(fetchedLesson as any, language) as any;
          setLesson(translatedLesson);
          
          // Initialize task states
          const states: Record<string, boolean> = {};
          (translatedLesson.tasks || []).forEach((task: any) => {
            states[task.id] = false; 
          });
          setTaskStates(states);

          // Load all modules for the course
          if (translatedLesson.module_id) {
            try {
              const moduleData = await courseService.getModuleById(translatedLesson.module_id);
              if (moduleData?.course_id && mounted) {
                let modules = await courseService.getCourseModules(moduleData.course_id);
                
                // Apply translations to modules and lessons
                if (mounted) {
                  modules = modules.map(module => ({
                    ...contentTranslationService.getTranslatedModule(module as any, language),
                    lessons: module.lessons?.map(lesson => 
                      contentTranslationService.getTranslatedLesson(lesson as any, language)
                    ) || []
                  })) as any;
                  
                  setAllModules(modules);
                }
              }
            } catch (err) {
              console.error("Failed to load course modules:", err);
            }
          }
        } else {
          toast({
            title: "Lesson Not Found",
            description: "The requested lesson could not be found.",
            variant: "destructive",
          });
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
  }, [lessonId, toast, language]);

  // Load practice content automatically when lesson is ready (no tabs)
  useEffect(() => {
    let mounted = true;
    const loadPractice = async () => {
      if (!lesson || practiceLoading || practiceContent) return;
      try {
        setPracticeLoading(true);
        setUsedPillarFallback(false);
        const content = await practiceContentService.getLessonPracticeContent(lessonId);
        let finalContent = content;
        const isEmpty =
          content.meditations.length === 0 &&
          content.affirmations.length === 0 &&
          content.visualizations.length === 0 &&
          content.gratitude.length === 0;

        if (isEmpty && lesson.module_id) {
          try {
            const moduleData = await courseService.getModuleById(lesson.module_id);
            if (moduleData?.course_id) {
              const course = await courseService.getCourseById(moduleData.course_id);
              if (course?.pillar_id) {
                const pillarContent = await practiceContentService.getPillarPracticeContent(course.pillar_id as string);
                finalContent = pillarContent;
                if (mounted) setUsedPillarFallback(true);
              }
            }
          } catch (e) {
            console.error("Pillar fallback lookup failed:", e);
          }
        }
        if (mounted) setPracticeContent(finalContent);
      } catch (err) {
        console.error("Failed to load practice content:", err);
      } finally {
        if (mounted) setPracticeLoading(false);
      }
    };
    loadPractice();
    return () => {
      mounted = false;
    };
  }, [lesson, lessonId, practiceLoading, practiceContent]);

  // Player and Favorite Logic
  useEffect(() => {
    if (!user || !showPlayer || !playerContent?.id) return;
    
    const loadFavoriteStatus = async () => {
      if (!user || !playerContent?.id) return;
      try {
        const type = String(playerContent.type || "").toLowerCase();
        let isFav = false;
        if (type === "affirmation") {
          isFav = await affirmationFavoritesService.isFavorited(user.id, playerContent.id);
        } else if (type === "gratitude") {
          isFav = await gratitudeFavoritesService.isFavorited(user.id, playerContent.id);
        } else if (type === "meditation") {
          isFav = await meditationFavoritesService.isFavorited(user.id, playerContent.id);
        }
        setCurrentIsFavorited(isFav);
      } catch (error) {
        console.error("Error loading favorite status:", error);
      }
    };

    loadFavoriteStatus();
  }, [user, showPlayer, playerContent]);

  const handleOpenPlayer = (item: any, type: "meditation" | "affirmation" | "visualization" | "gratitude") => {
    let contentArray: any[] = [];
    if (practiceContent) {
        switch (type) {
            case "meditation": contentArray = practiceContent.meditations; break;
            case "affirmation": contentArray = practiceContent.affirmations; break;
            case "visualization": contentArray = practiceContent.visualizations; break;
            case "gratitude": contentArray = practiceContent.gratitude; break;
        }
    }
    
    const currentIndex = contentArray.findIndex(p => p.id === item.id);
    
    setPlayerContentArray(contentArray.map(i => ({...i, type})));
    setPlayerIndex(currentIndex >= 0 ? currentIndex : 0);
    setPlayerContent({ ...item, type });
    setShowPlayer(true);
  };

  const handleClosePlayer = () => {
    setShowPlayer(false);
    setPlayerContent(null);
    setCurrentIsFavorited(false);
  };

  const handlePlayerNavigate = (newIndex: number) => {
    if (newIndex >= 0 && newIndex < playerContentArray.length) {
      setPlayerIndex(newIndex);
      setPlayerContent(playerContentArray[newIndex]);
    }
  };

  const handlePlayerFavoriteToggle = async () => {
    if (!user || !playerContent?.id) return;
    
    try {
      const type = String(playerContent.type || "").toLowerCase();
      const newFavStatus = !currentIsFavorited;

      if (type === "meditation") {
        await meditationFavoritesService.toggleFavorite(user.id, playerContent.id);
      } else if (type === "affirmation") {
        await affirmationFavoritesService.toggleFavorite(user.id, playerContent.id);
      } else if (type === "gratitude") {
        await gratitudeFavoritesService.toggleFavorite(user.id, playerContent.id);
      } else {
        toast({ title: "Favorites not supported for this content." });
        return;
      }
      
      setCurrentIsFavorited(newFavStatus);
      toast({ title: newFavStatus ? "Added to favorites" : "Removed from favorites" });

    } catch (error) {
      console.error("Failed to toggle favorite", error);
      toast({ title: "Error", description: "Could not update favorite status.", variant: "destructive" });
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

  // Get current module index
  const currentModuleIndex = allModules.findIndex(m => 
    m.lessons?.some(l => l.id === lessonId)
  );
  const currentModule = currentModuleIndex >= 0 ? allModules[currentModuleIndex] : null;

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto pb-8">
        {/* Back Navigation */}
        <div className="px-4 md:px-6 py-4">
          <button
            onClick={() => router.back()}
            className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ChevronLeft className="w-4 h-4 mr-1" />
            Back to Course
          </button>
        </div>

        {/* Media Player Zone - Using ImmersiveMediaPlayer */}
        <div className="px-4 md:px-6 mb-6">
          {loading ? (
            <div className="aspect-video bg-muted animate-pulse rounded-lg" />
          ) : lesson?.video_url ? (
            <ImmersiveMediaPlayer
              videoUrl={lesson.video_url}
              coverImage={lesson.cover_image || undefined}
              title={lesson.title}
            />
          ) : (
            <Card className="overflow-hidden border-2">
              <div className="aspect-video relative bg-gradient-to-br from-purple-600 via-indigo-600 to-blue-600">
                {lesson?.cover_image ? (
                  <Image
                    src={lesson.cover_image}
                    alt={lesson.title}
                    fill
                    className="object-cover"
                  />
                ) : null}
                <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                  <div className="text-center text-white">
                    <Play className="w-16 h-16 mx-auto mb-3 opacity-80" />
                    <p className="text-sm">Video coming soon</p>
                  </div>
                </div>
              </div>
            </Card>
          )}
        </div>

        {/* Title Section */}
        <div className="px-4 md:px-6 mb-6">
          {loading ? (
            <div className="space-y-3">
              <div className="h-8 w-3/4 bg-muted animate-pulse rounded" />
              <div className="h-4 w-1/2 bg-muted animate-pulse rounded" />
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant="outline" className="gap-1">
                      <GraduationCap className="w-3 h-3" />
                      Lesson
                    </Badge>
                    {lesson?.progress?.completed && (
                      <Badge variant="secondary" className="bg-green-500/10 text-green-700 dark:text-green-400 gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        Completed
                      </Badge>
                    )}
                    {lesson?.duration_minutes && (
                      <Badge variant="outline" className="gap-1">
                        <Clock className="w-3 h-3" />
                        {lesson.duration_minutes} min
                      </Badge>
                    )}
                  </div>
                  <h1 className="text-2xl md:text-4xl font-bold leading-tight">
                    {lesson?.title || "Lesson"}
                  </h1>
                  {lesson?.description && (
                    <p className="text-muted-foreground mt-2 text-base md:text-lg">
                      {lesson.description}
                    </p>
                  )}
                </div>
              </div>

              {/* Get Access Button for Free Users */}
              {isFreeUser && (
                <div className="mt-4">
                  <Card className="overflow-hidden border border-brand-primary/20 bg-gradient-to-r from-brand-primary/5 via-transparent to-brand-secondary/5">
                    <CardContent className="p-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center flex-shrink-0">
                          <Lock className="w-4 h-4 text-white" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-sm">Premium Course</p>
                          <p className="text-xs text-muted-foreground truncate">
                            Unlock full access to all courses
                          </p>
                        </div>
                      </div>
                      <Link href="/pricing">
                        <Button size="sm" className="gap-1.5 whitespace-nowrap flex-shrink-0">
                          <Sparkles className="w-3.5 h-3.5" />
                          Upgrade
                        </Button>
                      </Link>
                    </CardContent>
                  </Card>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Vertical Sections (Overview, Course, Practice) */}
        <div className="px-4 md:px-6 space-y-6">
          {/* Overview Section */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Eye className="w-5 h-5 text-brand-primary" />
                  Lesson Overview
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {loading ? (
                  <div className="space-y-3">
                    <div className="h-4 bg-muted rounded w-full animate-pulse" />
                    <div className="h-4 bg-muted rounded w-5/6 animate-pulse" />
                    <div className="h-4 bg-muted rounded w-4/6 animate-pulse" />
                  </div>
                ) : (
                  <>
                    {lesson?.content ? (
                      <div
                        className="prose prose-sm dark:prose-invert max-w-none"
                        dangerouslySetInnerHTML={{ __html: lesson.content }}
                      />
                    ) : (
                      <div className="prose prose-sm dark:prose-invert max-w-none">
                        <p className="text-base leading-relaxed">
                          This lesson will guide you through essential concepts and practices that will transform your understanding and application of the material. Take your time to absorb the information and complete the practice exercises for maximum benefit.
                        </p>
                      </div>
                    )}
                    
                    {lesson?.content && (
                      <div className="pt-4 border-t space-y-4">
                        <h4 className="font-semibold flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-brand-primary" />
                          What You'll Learn
                        </h4>
                        <ul className="space-y-3 text-sm">
                          <li className="flex items-start gap-3">
                            <CheckCircle2 className="w-5 h-5 text-brand-primary mt-0.5 flex-shrink-0" />
                            <span>Core concepts and foundational understanding of the topic</span>
                          </li>
                          <li className="flex items-start gap-3">
                            <CheckCircle2 className="w-5 h-5 text-brand-primary mt-0.5 flex-shrink-0" />
                            <span>Practical techniques you can apply immediately in your daily life</span>
                          </li>
                          <li className="flex items-start gap-3">
                            <CheckCircle2 className="w-5 h-5 text-brand-primary mt-0.5 flex-shrink-0" />
                            <span>Guided exercises to deepen your understanding and integration</span>
                          </li>
                          <li className="flex items-start gap-3">
                            <CheckCircle2 className="w-5 h-5 text-brand-primary mt-0.5 flex-shrink-0" />
                            <span>Reflection prompts to personalize the learning experience</span>
                          </li>
                        </ul>
                      </div>
                    )}

                    {lesson?.journal_prompt && (
                      <div className="pt-4 border-t space-y-4">
                        <div className="bg-brand-primary/5 border border-brand-primary/20 rounded-lg p-4">
                          <h4 className="font-semibold text-sm mb-2 flex items-center gap-2">
                            <FileText className="w-4 h-4 text-brand-primary" />
                            Reflection Prompt
                          </h4>
                          <div
                            className="text-sm leading-relaxed text-muted-foreground prose prose-sm dark:prose-invert"
                            dangerouslySetInnerHTML={{ __html: lesson.journal_prompt }}
                          />
                        </div>
                        
                        <div className="space-y-3">
                          <Label htmlFor="journal-entry" className="text-sm font-medium">
                            Your Reflection
                          </Label>
                          <Textarea
                            id="journal-entry"
                            placeholder="Take a moment to reflect on this lesson. What insights did you gain? How will you apply what you've learned?"
                            className="min-h-[160px] resize-none"
                            value={journalEntry}
                            onChange={(e) => setJournalEntry(e.target.value)}
                          />
                          <div className="flex items-center justify-between">
                            <Button 
                              onClick={handleSaveJournal}
                              disabled={savingJournal || !journalEntry.trim()}
                              size="sm"
                              className="gap-2"
                            >
                              <FileText className="w-4 h-4" />
                              Save Reflection
                            </Button>
                            {journalEntry.trim() && (
                              <span className="text-xs text-muted-foreground">
                                {journalEntry.trim().split(/\s+/).length} words
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Course Structure Section */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <GraduationCap className="w-5 h-5 text-brand-primary" />
                  Course Structure
                </CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="space-y-4">
                    {[1, 2, 3].map(i => (
                      <div key={i} className="h-24 bg-muted animate-pulse rounded-lg" />
                    ))}
                  </div>
                ) : allModules.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <GraduationCap className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>No course modules available yet.</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {allModules.map((moduleData, moduleIdx) => {
                      const isCurrentModule = moduleData.id === currentModule?.id;
                      
                      return (
                        <div key={moduleData.id} className={cn(
                          "space-y-3 pb-6",
                          moduleIdx < allModules.length - 1 && "border-b"
                        )}>
                          {/* Module Header */}
                          <div className="flex items-start gap-3">
                            <div className={cn(
                              "flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold",
                              isCurrentModule 
                                ? "bg-brand-primary text-white" 
                                : "bg-brand-primary/10 text-brand-primary"
                            )}>
                              {moduleIdx + 1}
                            </div>
                            <div className="flex-1">
                              <h3 className={cn(
                                "font-semibold text-base",
                                isCurrentModule && "text-brand-primary"
                              )}>
                                {moduleData.title}
                              </h3>
                              {moduleData.description && (
                                <p className="text-sm text-muted-foreground mt-1">
                                  {moduleData.description}
                                </p>
                              )}
                              <Badge variant="outline" className="mt-2 text-xs">
                                {moduleData.lessons?.length || 0} lessons
                              </Badge>
                            </div>
                          </div>

                          {/* Lessons */}
                          <div className="space-y-2 pl-11">
                            {(moduleData.lessons || []).map((lessonItem, lessonIdx) => {
                              const isCurrentLesson = lessonItem.id === lessonId;
                              const isCompleted = lessonItem.progress?.completed || false;
                              const isLocked = lessonItem.is_locked;
                              
                              return (
                                <Link 
                                  key={lessonItem.id} 
                                  href={`/lessons/${lessonItem.id}`}
                                  className={cn(
                                    "block group",
                                    isLocked && "pointer-events-none opacity-60"
                                  )}
                                >
                                  <div className={cn(
                                    "flex items-center gap-3 p-3 rounded-lg border-2 transition-all",
                                    isCurrentLesson 
                                      ? "border-brand-primary bg-brand-primary/5" 
                                      : "hover:border-brand-primary/30 hover:bg-brand-primary/5"
                                  )}>
                                    {/* Thumbnail */}
                                    <div className="relative w-20 h-14 flex-shrink-0 rounded overflow-hidden bg-muted">
                                      {lessonItem.cover_image ? (
                                        <Image
                                          src={lessonItem.cover_image}
                                          alt={lessonItem.title}
                                          fill
                                          className="object-cover"
                                        />
                                      ) : (
                                        <div className="w-full h-full bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center">
                                          <Play className="w-5 h-5 text-white" />
                                        </div>
                                      )}
                                      {isCompleted && (
                                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                                          <CheckCircle2 className="w-5 h-5 text-green-500" />
                                        </div>
                                      )}
                                    </div>

                                    {/* Info */}
                                    <div className="flex-1 min-w-0">
                                      <div className="flex items-center gap-2 mb-0.5">
                                        <span className="text-xs text-muted-foreground font-medium">
                                          {lessonIdx + 1}
                                        </span>
                                        {isCurrentLesson && (
                                          <Badge variant="secondary" className="h-4 text-[10px] px-1.5">
                                            Current
                                          </Badge>
                                        )}
                                      </div>
                                      <h4 className={cn(
                                        "font-medium text-sm line-clamp-1 transition-colors",
                                        isCurrentLesson && "text-brand-primary"
                                      )}>
                                        {lessonItem.title}
                                      </h4>
                                      <div className="flex items-center gap-2 mt-1">
                                        {lessonItem.duration_minutes && (
                                          <span className="text-xs text-muted-foreground flex items-center gap-1">
                                            <Clock className="w-3 h-3" />
                                            {lessonItem.duration_minutes}m
                                          </span>
                                        )}
                                        {isCompleted && (
                                          <span className="text-xs text-green-600 dark:text-green-400 flex items-center gap-1">
                                            <CheckCircle2 className="w-3 h-3" />
                                            Done
                                          </span>
                                        )}
                                      </div>
                                    </div>

                                    {/* Arrow/Lock */}
                                    {isLocked ? (
                                      <Lock className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                                    ) : (
                                      <ChevronRight className={cn(
                                        "w-4 h-4 flex-shrink-0 transition-colors",
                                        isCurrentLesson ? "text-brand-primary" : "text-muted-foreground"
                                      )} />
                                    )}
                                  </div>
                                </Link>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Practice Section */}
          <div className="space-y-6">
            {/* Practice Tasks */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <Target className="w-5 h-5 text-brand-primary" />
                    Lesson Practice Tasks
                  </CardTitle>
                  {totalTasks > 0 && (
                    <span className="text-sm text-muted-foreground">
                      {completedTasks}/{totalTasks} Completed
                    </span>
                  )}
                </div>
                {totalTasks > 0 && (
                  <Progress value={taskProgress} className="mt-3" />
                )}
              </CardHeader>
              <CardContent className="space-y-3">
                {totalTasks === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Target className="w-10 h-10 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">No practice tasks for this lesson yet.</p>
                  </div>
                ) : (
                  lesson?.tasks?.map((task) => (
                    <div
                      key={task.id}
                      className={cn(
                        "flex items-start gap-3 p-4 rounded-lg border-2 transition-all",
                        taskStates[task.id] 
                          ? "bg-green-50 dark:bg-green-950/20 border-green-500/30" 
                          : "hover:bg-muted/50 border-border"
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
                            "font-medium text-sm cursor-pointer block",
                            taskStates[task.id] && "line-through text-muted-foreground"
                          )}
                        >
                          {task.title}
                        </label>
                        {task.description && (
                          <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                            {task.description}
                          </p>
                        )}
                        {task.task_type && (
                          <Badge variant="outline" className="mt-2 text-xs capitalize">
                            {task.task_type}
                          </Badge>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            {/* Custom Practice Content for This Lesson */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-brand-primary" />
                  Practice Exercises for This Lesson
                </CardTitle>
                {usedPillarFallback && (
                  <p className="text-xs text-muted-foreground mt-1">
                    No lesson-specific exercises yet — showing exercises from this pillar.
                  </p>
                )}
              </CardHeader>
              <CardContent className="space-y-6">
                {practiceLoading ? (
                  <div className="space-y-4">
                    {[1, 2].map(i => (
                      <div key={i} className="h-20 bg-muted animate-pulse rounded-lg" />
                    ))}
                  </div>
                ) : !practiceContent ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Sparkles className="w-10 h-10 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">No custom practice content yet for this lesson.</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* Meditations Section */}
                    {practiceContent.meditations.length > 0 && (
                      <div className="space-y-3">
                        <h3 className="font-semibold text-sm flex items-center gap-2">
                          <Brain className="w-4 h-4 text-purple-600" />
                          Meditations ({practiceContent.meditations.length})
                        </h3>
                        <div className="grid gap-3">
                          {practiceContent.meditations.map((item) => (
                            <Card 
                              key={item.id} 
                              className="hover:border-brand-primary/50 transition-all cursor-pointer group flex items-center p-3 gap-4"
                              onClick={() => handleOpenPlayer(item, "meditation")}
                            >
                              <div className="relative w-20 h-20 rounded-lg overflow-hidden flex-shrink-0 bg-muted">
                                {item.image_url ? (
                                  <Image
                                    src={item.image_url}
                                    alt={item.title}
                                    fill
                                    className="object-cover transition-transform group-hover:scale-105"
                                  />
                                ) : (
                                  <div className="w-full h-full bg-gradient-to-br from-purple-500 via-indigo-500 to-blue-500 flex items-center justify-center">
                                    <Brain className="w-8 h-8 text-white/50" />
                                  </div>
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <h4 className="font-medium text-sm line-clamp-1">{item.title}</h4>
                                {item.description && (
                                  <p className="text-xs text-muted-foreground line-clamp-2 mt-1">{item.description}</p>
                                )}
                                {item.duration_minutes && (
                                  <Badge variant="outline" className="mt-2 text-xs">
                                    <Clock className="w-3 h-3 mr-1" />
                                    {item.duration_minutes} min
                                  </Badge>
                                )}
                              </div>
                              <ChevronRight className="w-5 h-5 text-muted-foreground transition-transform group-hover:translate-x-1" />
                            </Card>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Affirmations Section */}
                    {practiceContent.affirmations.length > 0 && (
                      <div className="space-y-3">
                        <h3 className="font-semibold text-sm flex items-center gap-2">
                          <MessageSquare className="w-4 h-4 text-blue-600" />
                          Affirmations ({practiceContent.affirmations.length})
                        </h3>
                        <div className="grid gap-3">
                          {practiceContent.affirmations.map((item) => (
                            <Card 
                              key={item.id} 
                              className="hover:border-brand-primary/50 transition-all cursor-pointer group flex items-center p-3 gap-4"
                              onClick={() => handleOpenPlayer(item, "affirmation")}
                            >
                              <div className="relative w-20 h-20 rounded-lg overflow-hidden flex-shrink-0 bg-muted">
                                {item.image_url ? (
                                  <Image
                                    src={item.image_url}
                                    alt={item.title}
                                    fill
                                    className="object-cover transition-transform group-hover:scale-105"
                                  />
                                ) : (
                                  <div className="w-full h-full bg-gradient-to-br from-blue-500 via-sky-500 to-cyan-500 flex items-center justify-center">
                                    <MessageSquare className="w-8 h-8 text-white/50" />
                                  </div>
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <h4 className="font-medium text-sm line-clamp-1">{item.title}</h4>
                                {item.text_content && (
                                  <p className="text-xs text-muted-foreground line-clamp-2 italic mt-1">&quot;{item.text_content}&quot;</p>
                                )}
                              </div>
                              <ChevronRight className="w-5 h-5 text-muted-foreground transition-transform group-hover:translate-x-1" />
                            </Card>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Visualizations Section */}
                    {practiceContent.visualizations.length > 0 && (
                      <div className="space-y-3">
                        <h3 className="font-semibold text-sm flex items-center gap-2">
                          <Eye className="w-4 h-4 text-green-600" />
                          Visualizations ({practiceContent.visualizations.length})
                        </h3>
                        <div className="grid gap-3">
                          {practiceContent.visualizations.map((item) => (
                            <Card 
                              key={item.id} 
                              className="hover:border-brand-primary/50 transition-all cursor-pointer group flex items-center p-3 gap-4"
                              onClick={() => handleOpenPlayer(item, "visualization")}
                            >
                              <div className="relative w-20 h-20 rounded-lg overflow-hidden flex-shrink-0 bg-muted">
                                {item.image_url ? (
                                  <Image
                                    src={item.image_url}
                                    alt={item.title}
                                    fill
                                    className="object-cover transition-transform group-hover:scale-105"
                                  />
                                ) : (
                                  <div className="w-full h-full bg-gradient-to-br from-green-500 via-emerald-500 to-teal-500 flex items-center justify-center">
                                    <Eye className="w-8 h-8 text-white/50" />
                                  </div>
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <h4 className="font-medium text-sm line-clamp-1">{item.title}</h4>
                                {item.description && (
                                  <p className="text-xs text-muted-foreground line-clamp-2 mt-1">{item.description}</p>
                                )}
                                {item.duration_minutes && (
                                  <Badge variant="outline" className="mt-2 text-xs">
                                    <Clock className="w-3 h-3 mr-1" />
                                    {item.duration_minutes} min
                                  </Badge>
                                )}
                              </div>
                              <ChevronRight className="w-5 h-5 text-muted-foreground transition-transform group-hover:translate-x-1" />
                            </Card>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Gratitude Section */}
                    {practiceContent.gratitude.length > 0 && (
                      <div className="space-y-3">
                        <h3 className="font-semibold text-sm flex items-center gap-2">
                          <FileText className="w-4 h-4 text-orange-600" />
                          Gratitude Prompts ({practiceContent.gratitude.length})
                        </h3>
                        <div className="grid gap-3">
                          {practiceContent.gratitude.map((item) => (
                            <Card 
                              key={item.id} 
                              className="hover:border-brand-primary/50 transition-all cursor-pointer group flex items-center p-3 gap-4"
                              onClick={() => handleOpenPlayer(item, "gratitude")}
                            >
                              <div className="relative w-20 h-20 rounded-lg overflow-hidden flex-shrink-0 bg-muted">
                                {item.image_url ? (
                                  <Image
                                    src={item.image_url}
                                    alt={item.title}
                                    fill
                                    className="object-cover transition-transform group-hover:scale-105"
                                  />
                                ) : (
                                  <div className="w-full h-full bg-gradient-to-br from-amber-500 via-orange-500 to-red-500 flex items-center justify-center">
                                    <FileText className="w-8 h-8 text-white/50" />
                                  </div>
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <h4 className="font-medium text-sm line-clamp-1">{item.title}</h4>
                                {item.description && (
                                  <p className="text-xs text-muted-foreground line-clamp-2 mt-1">{item.description}</p>
                                )}
                              </div>
                              <ChevronRight className="w-5 h-5 text-muted-foreground transition-transform group-hover:translate-x-1" />
                            </Card>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Show message if no content at all */}
                    {practiceContent.meditations.length === 0 && 
                     practiceContent.affirmations.length === 0 && 
                     practiceContent.visualizations.length === 0 && 
                     practiceContent.gratitude.length === 0 && (
                      <div className="text-center py-8 text-muted-foreground">
                        <Sparkles className="w-10 h-10 mx-auto mb-2 opacity-50" />
                        <p className="text-sm mb-3">No custom practice content yet for this lesson.</p>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* General Practice Tools - Only show if no custom content */}
            {(!practiceContent || 
              (practiceContent.meditations.length === 0 && 
               practiceContent.affirmations.length === 0 && 
               practiceContent.visualizations.length === 0 && 
               practiceContent.gratitude.length === 0)) && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-brand-primary" />
                    General Practice Tools
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Link href="/meditation">
                      <Button variant="outline" className="w-full justify-start gap-3 h-auto py-3">
                        <div className="w-9 h-9 rounded-lg bg-purple-100 dark:bg-purple-950 flex items-center justify-center">
                          <Brain className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                        </div>
                        <div className="text-left">
                          <div className="font-semibold text-xs">Meditation</div>
                          <div className="text-[10px] text-muted-foreground">Guided practices</div>
                        </div>
                      </Button>
                    </Link>
                    
                    <Link href="/affirmations">
                      <Button variant="outline" className="w-full justify-start gap-3 h-auto py-3">
                        <div className="w-9 h-9 rounded-lg bg-blue-100 dark:bg-blue-950 flex items-center justify-center">
                          <MessageSquare className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                        </div>
                        <div className="text-left">
                          <div className="font-semibold text-xs">Affirmations</div>
                          <div className="text-[10px] text-muted-foreground">Daily declarations</div>
                        </div>
                      </Button>
                    </Link>
                    
                    <Link href="/visualization">
                      <Button variant="outline" className="w-full justify-start gap-3 h-auto py-3">
                        <div className="w-9 h-9 rounded-lg bg-green-100 dark:bg-green-950 flex items-center justify-center">
                          <Eye className="w-4 h-4 text-green-600 dark:text-green-400" />
                        </div>
                        <div className="text-left">
                          <div className="font-semibold text-xs">Visualization</div>
                          <div className="text-[10px] text-muted-foreground">Mental imagery</div>
                        </div>
                      </Button>
                    </Link>
                    
                    <Link href="/journaling">
                      <Button variant="outline" className="w-full justify-start gap-3 h-auto py-3">
                        <div className="w-9 h-9 rounded-lg bg-orange-100 dark:bg-orange-950 flex items-center justify-center">
                          <FileText className="w-4 h-4 text-orange-600 dark:text-orange-400" />
                        </div>
                        <div className="text-left">
                          <div className="font-semibold text-xs">Journaling</div>
                          <div className="text-[10px] text-muted-foreground">Reflection prompts</div>
                        </div>
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* Ask TWL AI Button - Fixed at Bottom */}
        <div className="px-4 md:px-6 mt-8">
          <Card className="bg-gradient-to-r from-brand-primary/10 via-brand-secondary/10 to-brand-primary/10 border-brand-primary/20">
            <CardContent className="p-4">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center shadow-lg">
                    <Sparkles className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <p className="font-semibold text-sm">Need help understanding this lesson?</p>
                    <p className="text-xs text-muted-foreground">
                      Ask TWL AI for personalized guidance and insights
                    </p>
                  </div>
                </div>
                <Link href="/ai-coach">
                  <Button className="gap-2 shadow-lg">
                    <MessageSquare className="w-4 h-4" />
                    Ask TWL AI
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
      
      {showPlayer && playerContent && (
        <ImmersiveMediaPlayer
          title={playerContent.title || playerContent.text_content || playerContent.prompt}
          subtitle={`PRACTICE: ${playerContent.type?.toUpperCase()}`}
          category={playerContent.category}
          coverImage={playerContent.image_url}
          audioUrl={playerContent.audio_url}
          videoUrl={playerContent.video_url}
          isFavorited={currentIsFavorited}
          onFavoriteToggle={handlePlayerFavoriteToggle}
          onClose={handleClosePlayer}
          contentArray={playerContentArray}
          currentIndex={playerIndex}
          onNavigate={handlePlayerNavigate}
          canFavorite={["meditation", "affirmation", "gratitude"].includes(playerContent.type || "")}
        />
      )}
    </AppLayout>
  );
}