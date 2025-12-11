import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/router";
import Image from "next/image";
import { AppLayout } from "@/components/AppLayout";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { pillarsService, type Pillar as DBPillar } from "@/services/pillarsService";
import { cn } from "@/lib/utils";
import { Play, ChevronLeft, ChevronRight, Lock, Clock, CheckCircle2, Sparkles, MessageSquare, Brain, Eye, FileText, Loader2 } from "lucide-react";
import Link from "next/link";
import { courseService, type CourseWithModules, type ModuleWithLessons } from "@/services/courseService";
import { practiceContentService, type PracticeContent, type PracticeItem } from "@/services/practiceContentService";
import dynamic from "next/dynamic";
import { useToast } from "@/hooks/use-toast";
import { affirmationFavoritesService } from "@/services/affirmationFavoritesService";
import { gratitudeFavoritesService } from "@/services/gratitudeFavoritesService";
import { meditationFavoritesService } from "@/services/meditationFavoritesService";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { contentTranslationService } from "@/services/contentTranslationService";
import { useI18n } from "@/contexts/I18nContext";

const ImmersiveMediaPlayer = dynamic(
  () => import("@/components/ImmersiveMediaPlayer").then(m => m.ImmersiveMediaPlayer),
  { ssr: false }
);

type PillarMeta = {
  slug: string;
  name: string;
  coverImage: string;
  tagline?: string;
  sampleVideoUrl?: string;
};

const LOCAL_PILLAR_META: Record<string, PillarMeta> = {
  "mind-mastery": {
    slug: "mind-mastery",
    name: "Master Your Mind",
    coverImage: "/1._Master_Your_Mind.webp",
    tagline: "Unlock the limitless potential within you."
  },
  "energy-alignment": {
    slug: "energy-alignment",
    name: "Align with Opportunity",
    coverImage: "/2._Align_with_Opportunity.webp",
    tagline: "When your energy and beliefs move in harmony, life begins to flow in your favor."
  },
  "emotional-resilience": {
    slug: "emotional-resilience",
    name: "Emotional Liberation",
    coverImage: "/3._Emotional_Liberation.webp",
    tagline: "Release the weight you've carried for too long."
  },
  "belief-identity": {
    slug: "belief-identity",
    name: "Belief System Reprogramming",
    coverImage: "/4._Belief_System_Reprogramming.webp",
    tagline: "Your beliefs are the blueprint of your reality."
  },
  "vibration-quantum": {
    slug: "vibration-quantum",
    name: "Vibrational Alignment",
    coverImage: "/5._Vibrational_Alignment.webp",
    tagline: "Everything is energy — and you are a transmitter of frequency."
  },
  "quantum-manifestation": {
    slug: "quantum-manifestation",
    name: "Quantum Manifestation",
    coverImage: "/6._Quantum_Manifestation.webp",
    tagline: "Step beyond logic into the field of infinite possibilities."
  }
};

type PillarData = {
  id?: string;
  slug: string;
  name: string;
  description?: string;
  coverImage?: string;
  videoUrl?: string;
  tagline?: string;
};

export default function PillarDetailPage() {
  const router = useRouter();
  const slug = typeof router.query.slug === "string" ? router.query.slug : "";
  const includeDrafts = router.query.preview === "1" || router.query.preview === "true";
  const { user } = useUniversalAuth();
  const { toast } = useToast();
  const { language } = useI18n();

  const [loading, setLoading] = useState(true);
  const [pillar, setPillar] = useState<PillarData | null>(null);
  const [course, setCourse] = useState<CourseWithModules | null>(null);
  const [courseLoading, setCourseLoading] = useState(false);
  const [practiceContent, setPracticeContent] = useState<PracticeContent | null>(null);
  const [practiceLoading, setPracticeLoading] = useState(false);
  // Attempt flags to prevent infinite re-fetch when no content exists
  const [courseAttempted, setCourseAttempted] = useState(false);
  const [practiceAttempted, setPracticeAttempted] = useState(false);

  // Player State
  const [showPlayer, setShowPlayer] = useState(false);
  const [playerContent, setPlayerContent] = useState<any>(null);
  const [playerContentArray, setPlayerContentArray] = useState<any[]>([]);
  const [playerIndex, setPlayerIndex] = useState(0);
  const [currentIsFavorited, setCurrentIsFavorited] = useState(false);

  // Failsafe: if course/practice loading spins too long, stop after 8s and mark attempted
  useEffect(() => {
    if (!courseLoading) return;
    const t = setTimeout(() => {
      setCourseLoading(false);
      setCourseAttempted(true);
      console.warn("[Pillar] Course prefetch timeout reached. Stopping spinner.");
    }, 8000);
    return () => clearTimeout(t);
  }, [courseLoading]);

  useEffect(() => {
    if (!practiceLoading) return;
    const t = setTimeout(() => {
      setPracticeLoading(false);
      setPracticeAttempted(true);
      console.warn("[Pillar] Practice prefetch timeout reached. Stopping spinner.");
    }, 8000);
    return () => clearTimeout(t);
  }, [practiceLoading]);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      if (!slug) return;
      try {
        setLoading(true);
        // Try Supabase
        const dbPillar = await pillarsService.getPillarBySlug(slug).catch(() => null);
        const localMeta = LOCAL_PILLAR_META[slug];

        if (!mounted) return;

        const data: PillarData = {
          id: dbPillar?.id,
          slug,
          name: dbPillar?.name || localMeta?.name || "Pillar",
          description: dbPillar?.description || undefined,
          coverImage: localMeta?.coverImage,
          videoUrl: localMeta?.sampleVideoUrl,
          tagline: localMeta?.tagline
        };
        setPillar(data);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [slug]);

  // Reset attempts and cached content when slug changes
  useEffect(() => {
    setCourse(null);
    setPracticeContent(null);
    setCourseAttempted(false);
    setPracticeAttempted(false);
  }, [slug]);

  // Prefetch Course in background (so it's ready when user clicks)
  useEffect(() => {
    let mounted = true;
    const prefetchCourse = async () => {
      if (!pillar || courseLoading || course || courseAttempted) return;
      try {
        setCourseLoading(true);
        const dbPillar = await pillarsService.getPillarBySlug(slug).catch(() => null);
        if (!mounted || !dbPillar) {
          if (mounted) {
            setCourseLoading(false);
            setCourseAttempted(true);
          }
          return;
        }
        let courseData = await courseService.getCourseByPillarId(dbPillar.id, { includeDrafts });
        
        // Apply translations to course, modules, and lessons
        if (courseData && mounted) {
          courseData = {
            ...contentTranslationService.getTranslatedCourse(courseData as any, language),
            modules: courseData.modules?.map(module => ({
              ...contentTranslationService.getTranslatedModule(module as any, language),
              lessons: module.lessons?.map(lesson => 
                contentTranslationService.getTranslatedLesson(lesson as any, language)
              ) || []
            })) || []
          } as any;
          
          setCourse(courseData);
        }
      } catch (err) {
        console.error("[Pillar] Prefetch course failed:", err);
      } finally {
        if (mounted) {
          setCourseLoading(false);
          setCourseAttempted(true);
        }
      }
    };
    prefetchCourse();
    return () => {
      mounted = false;
    };
  }, [pillar, slug, includeDrafts, course, courseAttempted, language]);

  // Prefetch Practice in background (so it's ready when user clicks)
  useEffect(() => {
    let mounted = true;
    const prefetchPractice = async () => {
      if (!pillar || practiceLoading || practiceContent || practiceAttempted) return;
      try {
        setPracticeLoading(true);
        const dbPillar = await pillarsService.getPillarBySlug(slug).catch(() => null);
        if (!mounted || !dbPillar) {
          if (mounted) {
            setPracticeLoading(false);
            setPracticeAttempted(true);
          }
          return;
        }
        const content = await practiceContentService.getPillarPracticeContent(dbPillar.id);
        if (mounted) {
          setPracticeContent(content);
        }
      } catch (err) {
        console.error("[Pillar] Prefetch practice failed:", err);
      } finally {
        if (mounted) {
          setPracticeLoading(false);
          setPracticeAttempted(true);
        }
      }
    };
    prefetchPractice();
    return () => {
      mounted = false;
    };
  }, [pillar, slug, practiceContent, practiceAttempted]);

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

  const handleOpenPlayer = (item: PracticeItem, type: "meditation" | "affirmation" | "visualization" | "gratitude") => {
    let contentArray: PracticeItem[] = [];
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

  const title = pillar?.name || "Pillar";
  const description = pillar?.description || pillar?.tagline || "This pillar guides your transformation journey.";
  const coverImage = pillar?.coverImage;
  const videoUrl = pillar?.videoUrl;

  const PlayZone = useMemo(() => {
    return (
      <Card className="overflow-hidden border-2">
        <div className="relative">
          <AspectRatio ratio={16 / 9}>
            {videoUrl ? (
              <video
                src={videoUrl}
                controls
                playsInline
                className="w-full h-full object-cover bg-black"
                poster={coverImage}
              />
            ) : coverImage ? (
              <div className="relative w-full h-full">
                <Image
                  src={coverImage}
                  alt={title}
                  fill
                  className="object-cover will-change-transform"
                  priority
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-black/10 to-transparent" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="flex flex-col items-center gap-3">
                    <Button
                      size="lg"
                      className="rounded-full bg-white text-black hover:bg-white/90 shadow-xl"
                      disabled
                    >
                      <Play className="w-5 h-5 mr-2" />
                      Play
                    </Button>
                    <p className="text-xs text-white/80">Video coming soon</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-purple-600 via-indigo-600 to-blue-600 animate-pulse" />
            )}
          </AspectRatio>
        </div>
      </Card>
    );
  }, [videoUrl, coverImage, title]);

  return (
    <AppLayout>
      <div className="px-4 md:px-6 py-4 md:py-6 max-w-5xl mx-auto">
        {/* Back */}
        <div className="mb-4">
          <Link href="/pillars" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground">
            <ChevronLeft className="w-4 h-4 mr-1" />
            Back to Pillars
          </Link>
        </div>

        {/* Play zone */}
        {PlayZone}

        {/* Title and meta */}
        <div className="mt-4 md:mt-6">
          {loading ? (
            <div className="h-8 w-48 bg-muted animate-pulse rounded" />
          ) : (
            <div className="flex items-start justify-between gap-3">
              <div>
                <h1 className="text-2xl md:text-3xl font-bold leading-tight">{title}</h1>
                {pillar?.tagline && <p className="text-muted-foreground mt-1">{pillar.tagline}</p>}
              </div>
              <Badge className="self-start">Pillar</Badge>
            </div>
          )}
        </div>

        {/* Vertical Sections */}
        <div className="mt-6 md:mt-8 space-y-6">
          {/* Overview Section */}
          <Card>
            <CardHeader>
              <CardTitle>About this pillar</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-2">
                  <div className="h-4 bg-muted rounded w-5/6" />
                  <div className="h-4 bg-muted rounded w-4/6" />
                  <div className="h-4 bg-muted rounded w-3/6" />
                </div>
              ) : (
                <p className="leading-relaxed text-sm md:text-base text-muted-foreground">{description}</p>
              )}
            </CardContent>
          </Card>

          {/* Course Section */}
          <Card>
            <CardHeader>
              <CardTitle>Course</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {courseLoading && !courseAttempted ? (
                <div className="flex items-center justify-center py-10 text-muted-foreground gap-2" aria-busy="true">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Loading course content...</span>
                </div>
              ) : !course ? (
                <p className="text-sm text-muted-foreground">
                  No course content available yet for this pillar. Check back soon!
                </p>
              ) : (
                <div className="space-y-8">
                  {course.modules.map((module, moduleIdx) => (
                    <div key={module.id} className="space-y-4">
                      {/* Module Header */}
                      <div className="flex items-center gap-3">
                        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-brand-primary/10 flex items-center justify-center text-sm font-semibold text-brand-primary">
                          {moduleIdx + 1}
                        </div>
                        <div>
                          <h3 className="font-semibold text-base">{module.title}</h3>
                          {module.description && (
                            <p className="text-xs text-muted-foreground mt-0.5">{module.description}</p>
                          )}
                        </div>
                      </div>

                      {/* Lessons List */}
                      <div className="space-y-2 pl-11">
                        {module.lessons.map((lesson, lessonIdx) => {
                          const isCompleted = lesson.progress?.completed || false;
                          const isLocked = false; // Add your lock logic here based on prerequisites
                          
                          return (
                            <Link 
                              key={lesson.id} 
                              href={`/lessons/${lesson.id}`}
                              className={cn(
                                "block group",
                                isLocked && "pointer-events-none opacity-60"
                              )}
                            >
                              <div className="flex items-center gap-3 p-3 rounded-lg border-2 hover:border-brand-primary/50 hover:bg-brand-primary/5 transition-all">
                                {/* Thumbnail */}
                                <div className="relative w-24 h-16 flex-shrink-0 rounded-md overflow-hidden bg-muted">
                                  {lesson.cover_image ? (
                                    <Image
                                      src={lesson.cover_image}
                                      alt={lesson.title}
                                      fill
                                      className="object-cover"
                                    />
                                  ) : (
                                    <div className="w-full h-full bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center">
                                      <Play className="w-6 h-6 text-white" />
                                    </div>
                                  )}
                                  {isCompleted && (
                                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                                      <CheckCircle2 className="w-6 h-6 text-green-500" />
                                    </div>
                                  )}
                                </div>

                                {/* Lesson Info */}
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-start gap-2">
                                    <span className="text-xs text-muted-foreground font-medium">
                                      LESSON {module.order_index * 10 + lessonIdx + 1}
                                    </span>
                                  </div>
                                  <h4 className="font-medium text-sm mt-0.5 line-clamp-1 group-hover:text-brand-primary transition-colors">
                                    {lesson.title}
                                  </h4>
                                  <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                                    {lesson.duration_minutes && (
                                      <span className="flex items-center gap-1">
                                        <Clock className="w-3 h-3" />
                                        {lesson.duration_minutes} mins
                                      </span>
                                    )}
                                    {isCompleted && (
                                      <Badge variant="secondary" className="h-5 text-xs">
                                        Completed
                                      </Badge>
                                    )}
                                  </div>
                                </div>

                                {/* Lock Icon */}
                                {isLocked ? (
                                  <Lock className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                                ) : (
                                  <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-brand-primary transition-colors flex-shrink-0" />
                                )}
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Practice Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-brand-primary" />
                Practice Exercises for {title}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {practiceLoading && !practiceAttempted ? (
                <div className="flex items-center justify-center py-10 text-muted-foreground gap-2" aria-busy="true">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Loading practice content...</span>
                </div>
              ) : !practiceContent ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Sparkles className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p className="font-medium mb-1">No custom practice content yet</p>
                  <p className="text-sm">Practice exercises specific to this pillar will be added soon!</p>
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
                            <div className="relative w-16 h-16 rounded-md overflow-hidden flex-shrink-0 bg-muted">
                              {item.image_url ? (
                                <Image
                                  src={item.image_url}
                                  alt={item.title}
                                  fill
                                  className="object-cover transition-transform group-hover:scale-105"
                                  sizes="64px"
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
                                  sizes="80px"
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
                                  sizes="80px"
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
                                  sizes="80px"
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
                    <div className="text-center py-12 text-muted-foreground">
                      <Sparkles className="w-12 h-12 mx-auto mb-3 opacity-50" />
                      <p className="font-medium mb-1">No custom practice content yet</p>
                      <p className="text-sm mb-4">Practice exercises specific to this pillar will be added soon!</p>
                      <div className="pt-4">
                        <Link href="/explore">
                          <Button variant="outline" className="gap-2">
                            <Sparkles className="w-4 h-4" />
                            Explore General Practice Content
                          </Button>
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Ask TWL AI Button - Fixed at Bottom */}
        <div className="mt-8">
          <Card className="bg-gradient-to-r from-brand-primary/10 via-brand-secondary/10 to-brand-primary/10 border-brand-primary/20">
            <CardContent className="p-4">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center shadow-lg">
                    <Sparkles className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <p className="font-semibold text-sm">Need guidance on this pillar?</p>
                    <p className="text-xs text-muted-foreground">
                      Ask TWL AI for personalized insights and support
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
