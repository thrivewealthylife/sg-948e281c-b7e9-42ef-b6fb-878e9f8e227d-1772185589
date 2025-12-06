import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { ImmersiveMediaPlayer } from "@/components/ImmersiveMediaPlayer";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { 
  Sparkles, 
  Play,
  Volume2,
  BookOpen,
  Heart,
  Plus,
  TrendingUp,
  Award,
  Search,
  Filter,
  Star,
  Edit,
  Trash2,
  Flame,
  Smile,
  Meh,
  Frown,
  Loader2,
  Clock,
  ArrowLeft,
  BookHeart
} from "lucide-react";
import {
  gratitudeLibraryService,
  GratitudeItem
} from "@/services/contentLibraryService";
import { gratitudeJournalService } from "@/services/gratitudeJournalService";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { gratitudeFavoritesService } from "@/services/gratitudeFavoritesService";
import type { Database } from "@/integrations/supabase/types";
import { DEFAULT_CARD_GRID } from "@/lib/utils";
import { useI18n } from "@/contexts/I18nContext";

type GratitudeEntry = Database["public"]["Tables"]["gratitude_entries"]["Row"];

const MOODS = [
  { value: "joyful", label: "Joyful", icon: Smile, color: "from-yellow-400 to-orange-500" },
  { value: "peaceful", label: "Peaceful", icon: Meh, color: "from-blue-400 to-cyan-500" },
  { value: "reflective", label: "Reflective", icon: Frown, color: "from-purple-400 to-pink-500" },
  { value: "grateful", label: "Grateful", icon: Heart, color: "from-rose-400 to-pink-500" },
  { value: "hopeful", label: "Hopeful", icon: Star, color: "from-green-400 to-emerald-500" },
];

export default function GratitudePage() {
  const router = useRouter();
  const { user } = useUniversalAuth();
  const { toast } = useToast();
  const { t } = useI18n();

  // Prompt library state
  const [gratitudePrompts, setGratitudePrompts] = useState<GratitudeItem[]>([]);
  const [isLoadingPrompts, setIsLoadingPrompts] = useState(true);
  const [showPlayer, setShowPlayer] = useState(false);
  const [playerGratitude, setPlayerGratitude] = useState<GratitudeItem | null>(null);
  const [playerIndex, setPlayerIndex] = useState(0);
  const [currentIsFavorited, setCurrentIsFavorited] = useState(false);

  // Journal state
  const [entries, setEntries] = useState<GratitudeEntry[]>([]);
  const [isLoadingEntries, setIsLoadingEntries] = useState(true);
  const [showNewEntryDialog, setShowNewEntryDialog] = useState(false);
  const [editingEntry, setEditingEntry] = useState<GratitudeEntry | null>(null);
  const [savingEntry, setSavingEntry] = useState(false);

  // Form state
  const [entryText, setEntryText] = useState("");
  const [selectedMood, setSelectedMood] = useState<string>("grateful");
  const [entryTags, setEntryTags] = useState("");

  // Stats state
  const [stats, setStats] = useState<{
    totalEntries: number;
    currentStreak: number;
    longestStreak: number;
    entriesThisWeek: number;
    favoriteCount: number;
  }>({
    totalEntries: 0,
    currentStreak: 0,
    longestStreak: 0,
    entriesThisWeek: 0,
    favoriteCount: 0,
  });

  // View state
  const [activeView, setActiveView] = useState<"journal" | "library">("journal");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterMood, setFilterMood] = useState<string>("all");
  const [mounted, setMounted] = useState(false);

  // Prevent hydration errors from date rendering
  useEffect(() => {
    setMounted(true);
  }, []);

  // Read category from query string for deep-link view
  const categoryParamRaw = typeof router.query.category === "string" ? router.query.category : undefined;
  const selectedCategoryItems = categoryParamRaw
    ? gratitudePrompts.filter(
        (g) => (g.category || "").toLowerCase() === categoryParamRaw.toLowerCase()
      )
    : [];

  useEffect(() => {
    if (categoryParamRaw) {
      setActiveView("library");
    }
  }, [categoryParamRaw]);

  useEffect(() => {
    loadGratitudePrompts();
    if (user) {
      loadEntries();
      loadStats();
    }
  }, [user]);

  useEffect(() => {
    if (user && playerGratitude) {
      loadFavoriteStatus();
    }
  }, [user, playerGratitude]);

  const loadFavoriteStatus = async () => {
    if (!user || !playerGratitude?.id) return;
    
    try {
      const isFav = await gratitudeFavoritesService.isFavorited(user.id, playerGratitude.id);
      setCurrentIsFavorited(isFav);
    } catch (error) {
      console.error("Error loading favorite status:", error);
    }
  };

  const loadGratitudePrompts = async () => {
    try {
      setIsLoadingPrompts(true);
      const data = await gratitudeLibraryService.getAll();
      setGratitudePrompts(data);
    } catch (error) {
      console.error("Error loading gratitude prompts:", error);
    } finally {
      setIsLoadingPrompts(false);
    }
  };

  const loadEntries = async () => {
    if (!user) return;
    
    try {
      setIsLoadingEntries(true);
      const data = await gratitudeJournalService.getUserEntries(user.id, { limit: 100 });
      setEntries(data);
    } catch (error) {
      console.error("Error loading entries:", error);
      toast({
        title: t('common.error', "Error loading entries"),
        description: t('common.tryRefresh', "Please try refreshing the page"),
        variant: "destructive",
      });
    } finally {
      setIsLoadingEntries(false);
    }
  };

  const loadStats = async () => {
    if (!user) return;
    
    try {
      const statsData = await gratitudeJournalService.getEntryStats(user.id);
      setStats(statsData);
    } catch (error) {
      console.error("Error loading stats:", error);
    }
  };

  const handleSaveEntry = async () => {
    if (!user || !entryText.trim()) return;
    
    try {
      setSavingEntry(true);
      
      const tagsArray = entryTags
        .split(",")
        .map(tag => tag.trim())
        .filter(tag => tag.length > 0);

      if (editingEntry) {
        await gratitudeJournalService.updateEntry(editingEntry.id, {
          entry_text: entryText,
          mood: selectedMood,
          tags: tagsArray,
        });
        
        toast({
          title: t('gratitude.entryUpdated', "Entry updated!"),
          description: t('gratitude.entrySavedDesc', "Your gratitude entry has been saved"),
        });
      } else {
        const newEntry = await gratitudeJournalService.createEntry({
          user_id: user.id,
          entry_text: entryText,
          mood: selectedMood,
          tags: tagsArray,
          is_favorite: false,
        });
        
        setEntries([newEntry, ...entries]);
        
        toast({
          title: t('gratitude.entrySaved', "Entry saved!"),
          description: t('gratitude.entryRecorded', "Your gratitude has been recorded"),
        });
      }

      setEntryText("");
      setSelectedMood("grateful");
      setEntryTags("");
      setEditingEntry(null);
      setShowNewEntryDialog(false);
      
      await loadEntries();
      await loadStats();
    } catch (error) {
      console.error("Error saving entry:", error);
      toast({
        title: t('common.error', "Error saving entry"),
        description: t('common.tryAgain', "Please try again"),
        variant: "destructive",
      });
    } finally {
      setSavingEntry(false);
    }
  };

  const handleEditEntry = (entry: GratitudeEntry) => {
    setEditingEntry(entry);
    setEntryText(entry.entry_text);
    setSelectedMood(entry.mood || "grateful");
    setEntryTags(entry.tags?.join(", ") || "");
    setShowNewEntryDialog(true);
  };

  const handleDeleteEntry = async (entryId: string) => {
    if (!confirm(t('common.deleteConfirm', "Are you sure you want to delete this entry?"))) return;
    
    try {
      await gratitudeJournalService.deleteEntry(entryId);
      setEntries(entries.filter(e => e.id !== entryId));
      await loadStats();
      
      toast({
        title: t('common.deleted', "Entry deleted"),
        description: t('common.removed', "Your entry has been removed"),
      });
    } catch (error) {
      console.error("Error deleting entry:", error);
      toast({
        title: t('common.error', "Error deleting entry"),
        description: t('common.tryAgain', "Please try again"),
        variant: "destructive",
      });
    }
  };

  const handleToggleFavorite = async (entryId: string, currentStatus: boolean) => {
    try {
      await gratitudeJournalService.toggleFavorite(entryId, !currentStatus);
      setEntries(entries.map(e => 
        e.id === entryId ? { ...e, is_favorite: !currentStatus } : e
      ));
      await loadStats();
      
      toast({
        title: !currentStatus ? t('affirmations.addedToFavorites', "Added to favorites") : t('affirmations.removedFromFavorites', "Removed from favorites"),
      });
    } catch (error) {
      console.error("Error toggling favorite:", error);
      toast({
        title: t('common.error', "Error updating favorite"),
        description: t('common.tryAgain', "Please try again"),
        variant: "destructive",
      });
    }
  };

  const handleOpenPlayer = (gratitude: GratitudeItem) => {
    const index = gratitudePrompts.findIndex(g => g.id === gratitude.id);
    setPlayerIndex(index >= 0 ? index : 0);
    setPlayerGratitude(gratitude);
    setShowPlayer(true);
  };

  const handleNavigate = (newIndex: number) => {
    if (newIndex >= 0 && newIndex < gratitudePrompts.length) {
      setPlayerIndex(newIndex);
      setPlayerGratitude(gratitudePrompts[newIndex]);
    }
  };

  const handleClosePlayer = () => {
    setShowPlayer(false);
    setPlayerGratitude(null);
    setCurrentIsFavorited(false);
  };

  const handlePlayerFavoriteToggle = async () => {
    if (!user || !playerGratitude?.id) {
      toast({
        title: t('auth.signInRequired', "Sign in required"),
        description: t('auth.signInToSave', "Please sign in to save favorites"),
        variant: "destructive"
      });
      return;
    }
    
    try {
      const newFavStatus = await gratitudeFavoritesService.toggleFavorite(user.id, playerGratitude.id);
      setCurrentIsFavorited(newFavStatus);
      
      toast({
        title: newFavStatus ? t('affirmations.addedToFavorites', "Added to favorites") : t('affirmations.removedFromFavorites', "Removed from favorites"),
      });
    } catch (error) {
      console.error("Error toggling favorite:", error);
      toast({
        title: t('common.error', "Error"),
        description: t('common.updateFailed', "Failed to update favorite status"),
        variant: "destructive"
      });
    }
  };

  const categorizedGratitude = gratitudePrompts.reduce((acc, gratitude) => {
    const category = gratitude.category;
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(gratitude);
    return acc;
  }, {} as Record<string, GratitudeItem[]>);

  // Filter entries
  const filteredEntries = entries.filter(entry => {
    const matchesSearch = searchTerm 
      ? entry.entry_text.toLowerCase().includes(searchTerm.toLowerCase())
      : true;
    const matchesMood = filterMood === "all" || entry.mood === filterMood;
    return matchesSearch && matchesMood;
  });

  // Categorize entries by tags (primary category) or mood (fallback)
  const categorizedEntries = filteredEntries.reduce((acc, entry) => {
    let category = "Uncategorized";
    
    if (entry.tags && entry.tags.length > 0) {
      category = entry.tags[0].charAt(0).toUpperCase() + entry.tags[0].slice(1);
    } else if (entry.mood) {
      const moodObj = MOODS.find(m => m.value === entry.mood);
      category = moodObj ? moodObj.label : "General";
    }
    
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(entry);
    return acc;
  }, {} as Record<string, GratitudeEntry[]>);

  const getMoodIcon = (mood: string) => {
    const moodObj = MOODS.find(m => m.value === mood);
    return moodObj ? moodObj.icon : Heart;
  };

  const getMoodColor = (mood: string) => {
    const moodObj = MOODS.find(m => m.value === mood);
    return moodObj ? moodObj.color : "from-rose-400 to-pink-500";
  };

  if (!user) {
    return (
      <AppLayout hideTopMenu>
        <div className="flex items-center justify-center min-h-screen">
          <Card className="max-w-md w-full mx-4">
            <CardContent className="pt-6 text-center space-y-4">
              <BookHeart className="w-16 h-16 text-muted-foreground mx-auto" />
              <div className="space-y-2">
                <h3 className="text-lg font-semibold">{t('auth.signInRequired', "Sign in to start your gratitude journal")}</h3>
                <p className="text-sm text-muted-foreground">
                  {t('gratitude.signInDesc', "Create an account to write and track your daily gratitude")}
                </p>
              </div>
              <Button onClick={() => router.push("/login")} className="w-full">
                {t('auth.signIn', "Sign In")}
              </Button>
            </CardContent>
          </Card>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout hideTopMenu>
      <div className="min-h-screen pb-32 lg:pb-6">
        {/* Streamlined Hero Header - Reduced height */}
        <div className="relative h-[25vh] overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-rose-500 via-pink-500 to-orange-400"></div>
          <div className="absolute inset-0 opacity-20">
            <div className="absolute top-0 left-0 w-96 h-96 bg-pink-300 rounded-full mix-blend-multiply filter blur-3xl animate-blob"></div>
            <div className="absolute top-0 right-0 w-96 h-96 bg-orange-300 rounded-full mix-blend-multiply filter blur-3xl animate-blob animation-delay-2000"></div>
          </div>
          
          <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/10"></div>
          
          <div className="relative h-full flex flex-col justify-center px-4 sm:px-6 lg:px-8">
            <div className="max-w-6xl mx-auto w-full">
              {/* Back button and title on same line */}
              <div className="flex items-center gap-3 mb-3">
                <button
                  onClick={() => router.back()}
                  className="hover:bg-white/10 rounded-lg p-2 transition-colors inline-flex items-center text-white flex-shrink-0"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <h1 className="text-3xl sm:text-4xl font-bold text-white leading-tight drop-shadow-lg">
                  {t('gratitude.title', "Gratitude Journal")}
                </h1>
              </div>
              
              <p className="text-sm sm:text-base text-white/90 max-w-2xl leading-relaxed drop-shadow ml-14">
                {t('gratitude.subtitle', "Cultivate appreciation through daily reflection")}
              </p>
            </div>
          </div>
          
          <div className="absolute bottom-0 left-0 right-0">
            <svg viewBox="0 0 1440 60" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-auto">
              <path d="M0 60L48 55C96 50 192 40 288 37.5C384 35 480 40 576 42.5C672 45 768 45 864 42.5C960 40 1056 35 1152 32.5C1248 30 1344 30 1392 30L1440 30V60H1392C1344 60 1248 60 1152 60C1056 60 960 60 864 60C768 60 672 60 576 60C480 60 384 60 288 60C192 60 96 60 48 60H0Z" fill="currentColor" className="text-background"/>
            </svg>
          </div>
        </div>

        <div className="container mx-auto px-4 sm:px-6 lg:px-8 -mt-6 relative z-10 mb-8">
          {/* View Toggle - More distinct button styling */}
          <div className="flex justify-center mb-6">
            <div className="inline-flex rounded-xl bg-white dark:bg-gray-900 p-1.5 shadow-xl border-2 border-gray-200 dark:border-gray-700">
              <Button
                variant={activeView === "journal" ? "default" : "ghost"}
                onClick={() => setActiveView("journal")}
                className={`rounded-lg px-6 py-2.5 font-semibold transition-all ${
                  activeView === "journal" 
                    ? "bg-gradient-to-r from-brand-primary to-brand-secondary text-white shadow-lg" 
                    : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800"
                }`}
              >
                <BookHeart className="w-4 h-4 mr-2" />
                {t('gratitude.myJournal', "My Journal")}
              </Button>
              <Button
                variant={activeView === "library" ? "default" : "ghost"}
                onClick={() => setActiveView("library")}
                className={`rounded-lg px-6 py-2.5 font-semibold transition-all ${
                  activeView === "library" 
                    ? "bg-gradient-to-r from-brand-primary to-brand-secondary text-white shadow-lg" 
                    : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800"
                }`}
              >
                <Sparkles className="w-4 h-4 mr-2" />
                {t('gratitude.promptLibrary', "Prompt Library")}
              </Button>
            </div>
          </div>

          {activeView === "journal" ? (
            <div className="space-y-6">
              {/* Compact Stats Dashboard - Single elegant card */}
              <Card className="shadow-lg border-2 border-brand-primary/10 hover:border-brand-primary/20 transition-colors mb-6">
                <CardContent className="p-6">
                  <div className="grid grid-cols-4 gap-3">
                    <div className="flex flex-col items-center gap-1">
                      <div className={`w-8 h-8 rounded-xl bg-gradient-to-br ${getMoodColor("grateful")} flex items-center justify-center shadow-md`}>
                        <Flame className="w-4 h-4 text-white" />
                      </div>
                      <div className="text-center">
                        <p className="text-2xl font-bold text-foreground whitespace-nowrap">{stats.currentStreak}</p>
                        <p className="text-xs text-muted-foreground whitespace-nowrap">{t('profile.stats.dayStreak', "Day Streak")}</p>
                      </div>
                    </div>
                    
                    <div className="flex flex-col items-center gap-1">
                      <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-400 to-cyan-500 flex items-center justify-center shadow-md">
                        <BookHeart className="w-4 h-4 text-white" />
                      </div>
                      <div className="text-center">
                        <p className="text-2xl font-bold text-foreground whitespace-nowrap">{stats.totalEntries}</p>
                        <p className="text-xs text-muted-foreground whitespace-nowrap">{t('profile.stats.totalEntries', "Total Entries")}</p>
                      </div>
                    </div>
                    
                    <div className="flex flex-col items-center gap-1">
                      <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center shadow-md">
                        <TrendingUp className="w-4 h-4 text-white" />
                      </div>
                      <div className="text-center">
                        <p className="text-2xl font-bold text-foreground whitespace-nowrap">{stats.entriesThisWeek}</p>
                        <p className="text-xs text-muted-foreground whitespace-nowrap">{t('time.thisWeek', "This Week")}</p>
                      </div>
                    </div>
                    
                    <div className="flex flex-col items-center gap-1">
                      <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-yellow-400 to-amber-500 flex items-center justify-center shadow-md">
                        <Award className="w-4 h-4 text-white" />
                      </div>
                      <div className="text-center">
                        <p className="text-2xl font-bold text-foreground whitespace-nowrap">{stats.longestStreak}</p>
                        <p className="text-xs text-muted-foreground whitespace-nowrap">{t('profile.stats.bestStreak', "Best Streak")}</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Search and Filter - Single Row */}
              {entries.length > 0 && (
                <Card className="shadow-lg">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          placeholder={t('journaling.searchEntries', "Search your entries...")}
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="pl-10"
                        />
                      </div>
                      <Select value={filterMood} onValueChange={setFilterMood}>
                        <SelectTrigger className="w-auto min-w-[44px] px-3">
                          <Filter className="w-4 h-4" />
                        </SelectTrigger>
                        <SelectContent align="end">
                          <SelectItem value="all">{t('affirmations.allCategories', "All Moods")}</SelectItem>
                          {MOODS.map(mood => (
                            <SelectItem key={mood.value} value={mood.value}>
                              {mood.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Categorized Entries with Carousels */}
              {isLoadingEntries ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-brand-primary" />
                </div>
              ) : filteredEntries.length === 0 ? (
                <Card className="border-2 border-dashed border-border">
                  <CardContent className="p-12 text-center space-y-4">
                    <BookHeart className="w-16 h-16 text-muted-foreground/30 mx-auto" />
                    <div className="space-y-2">
                      <h4 className="text-lg font-semibold text-foreground">
                        {entries.length === 0 ? t('gratitude.startJourney', "Start your gratitude journey") : t('journaling.noMatches', "No entries match your filters")}
                      </h4>
                      <p className="text-sm text-muted-foreground max-w-md mx-auto">
                        {entries.length === 0 
                          ? t('gratitude.clickPlus', "Click the + button to write your first gratitude entry")
                          : t('journaling.adjustFilters', "Try adjusting your search or filter criteria")}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-8">
                  {Object.entries(categorizedEntries).map(([category, categoryEntries]) => (
                    <div key={category} className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
                          {category}
                          <Badge variant="secondary" className="text-xs">
                            {categoryEntries.length}
                          </Badge>
                        </h2>
                      </div>

                      <Carousel
                        opts={{
                          align: "start",
                          loop: false,
                        }}
                        className="w-full"
                      >
                        <CarouselContent className="-ml-2 md:-ml-4">
                          {categoryEntries.map((entry) => {
                            const MoodIcon = getMoodIcon(entry.mood || "grateful");
                            return (
                              <CarouselItem
                                key={entry.id}
                                className="pl-2 md:pl-4 basis-full sm:basis-1/2 lg:basis-1/4"
                              >
                                <Card className="group hover:shadow-xl transition-all h-full border-2 hover:border-brand-primary/30">
                                  <CardContent className="p-4 h-full flex flex-col">
                                    <div className="flex items-start gap-3 mb-3">
                                      <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${getMoodColor(entry.mood || "grateful")} flex items-center justify-center flex-shrink-0 shadow-md`}>
                                        <MoodIcon className="w-4 h-4 text-white" />
                                      </div>
                                      
                                      <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between gap-2 mb-1">
                                          <Badge variant="outline" className="text-xs">
                                            {MOODS.find(m => m.value === entry.mood)?.label || "Grateful"}
                                          </Badge>
                                          <div className="flex items-center gap-1">
                                            <Button
                                              size="icon"
                                              variant="ghost"
                                              onClick={() => handleToggleFavorite(entry.id, entry.is_favorite || false)}
                                              className="h-7 w-7"
                                            >
                                              <Star className={`w-3.5 h-3.5 ${entry.is_favorite ? "fill-yellow-400 text-yellow-400" : ""}`} />
                                            </Button>
                                            <Button
                                              size="icon"
                                              variant="ghost"
                                              onClick={() => handleEditEntry(entry)}
                                              className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
                                            >
                                              <Edit className="w-3.5 h-3.5" />
                                            </Button>
                                            <Button
                                              size="icon"
                                              variant="ghost"
                                              onClick={() => handleDeleteEntry(entry.id)}
                                              className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-100 dark:hover:bg-red-900/20"
                                            >
                                              <Trash2 className="w-3.5 h-3.5 text-red-600" />
                                            </Button>
                                          </div>
                                        </div>
                                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                          <Clock className="w-3 h-3" />
                                          {mounted && entry.created_at ? new Date(entry.created_at).toLocaleDateString("en-US", { 
                                            month: "short", 
                                            day: "numeric" 
                                          }) : "Loading..."}
                                        </div>
                                      </div>
                                    </div>
                                    
                                    <p className="text-sm text-foreground leading-relaxed line-clamp-4 flex-1">
                                      {entry.entry_text}
                                    </p>
                                    
                                    {entry.tags && entry.tags.length > 0 && (
                                      <div className="flex flex-wrap gap-1.5 mt-3 pt-3 border-t">
                                        {entry.tags.slice(0, 3).map((tag, idx) => (
                                          <Badge key={idx} variant="secondary" className="text-xs px-2 py-0">
                                            {tag}
                                          </Badge>
                                        ))}
                                        {entry.tags.length > 3 && (
                                          <Badge variant="secondary" className="text-xs px-2 py-0">
                                            +{entry.tags.length - 3}
                                          </Badge>
                                        )}
                                      </div>
                                    )}
                                  </CardContent>
                                </Card>
                              </CarouselItem>
                            );
                          })}
                        </CarouselContent>
                        <div className="flex items-center justify-center gap-2 mt-4">
                          <CarouselPrevious className="relative left-0 translate-y-0" />
                          <CarouselNext className="relative right-0 translate-y-0" />
                        </div>
                      </Carousel>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <>
            {/* Library View with optional category deep-link */}
            <div className="space-y-12">
              {categoryParamRaw ? (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h2 className="text-2xl sm:text-3xl font-bold text-foreground">
                      {categoryParamRaw}
                    </h2>
                    <Button
                      variant="ghost"
                      onClick={() => router.push("/gratitude")}
                      className="text-muted-foreground hover:text-foreground uppercase text-sm font-medium"
                    >
                      {t('affirmations.allCategories', "ALL CATEGORIES")}
                    </Button>
                  </div>
                  {isLoadingPrompts ? (
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                      {[1, 2, 3, 4].map((j) => (
                        <Skeleton key={j} className="aspect-square rounded-lg" />
                      ))}
                    </div>
                  ) : selectedCategoryItems.length === 0 ? (
                    <div className="text-sm text-muted-foreground py-8">
                      {t('affirmations.noAffirmations', "No affirmations found in this category.")}
                    </div>
                  ) : (
                    <div className={DEFAULT_CARD_GRID}>
                      {selectedCategoryItems.map((gratitude) => (
                        <Card
                          key={gratitude.id}
                          className="group cursor-pointer hover:shadow-2xl transition-all duration-300 hover:scale-[1.02] overflow-hidden border-2 hover:border-brand-primary/50 aspect-square"
                          onClick={() => handleOpenPlayer(gratitude)}
                        >
                          <CardContent className="p-0 h-full relative">
                            <div className="absolute inset-0 overflow-hidden">
                              {gratitude.image_url ? (
                                <img
                                  src={gratitude.image_url}
                                  alt={gratitude.prompt}
                                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                                />
                              ) : (
                                <div className="w-full h-full bg-gradient-to-br from-rose-500 via-pink-500 to-orange-400 opacity-80">
                                  <div className="w-full h-full flex items-center justify-center">
                                    <Heart className="w-16 h-16 text-white/30 fill-current" />
                                  </div>
                                </div>
                              )}
                            </div>
                            
                            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
                            
                            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10">
                              <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-white/95 backdrop-blur-sm flex items-center justify-center shadow-2xl transform group-hover:scale-110 transition-transform">
                                <Play className="w-8 h-8 md:w-10 md:h-10 text-brand-primary ml-1" fill="currentColor" />
                              </div>
                            </div>

                            <div className="absolute top-3 left-3 right-3 flex items-start justify-between z-20">
                              <Badge 
                                variant="outline" 
                                className="bg-white/95 text-gray-900 border-0 backdrop-blur-sm text-xs font-medium shadow-lg"
                              >
                                {gratitude.category}
                              </Badge>

                              {gratitude.has_audio ? (
                                <Badge className="bg-white/95 text-gray-900 border-0 backdrop-blur-sm gap-1.5 shadow-lg">
                                  <Volume2 className="w-3 h-3" />
                                  <span className="hidden sm:inline">Audio</span>
                                </Badge>
                              ) : (
                                <Badge className="bg-white/95 text-gray-900 border-0 backdrop-blur-sm gap-1.5 shadow-lg">
                                  <BookOpen className="w-3 h-3" />
                                  <span className="hidden sm:inline">Text</span>
                                </Badge>
                              )}
                            </div>

                            <div className="absolute bottom-0 left-0 right-0 p-3 md:p-4 z-20">
                              <h3 className="font-semibold text-white text-sm md:text-base line-clamp-2 leading-tight drop-shadow-lg mb-1.5">
                                {gratitude.prompt}
                              </h3>
                              <div className="flex items-center justify-between">
                                <p className="text-xs text-white/90 font-medium">
                                  2-5 Min
                                </p>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <>
                  {isLoadingPrompts ? (
                    <div className="space-y-12">
                      {[1, 2, 3].map((i) => (
                        <div key={i} className="space-y-4">
                          <Skeleton className="h-8 w-48" />
                          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                            {[1, 2, 3, 4].map((j) => (
                              <Skeleton key={j} className="aspect-square rounded-lg" />
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    Object.entries(categorizedGratitude).map(([category, items]) => (
                      <div key={category} className="space-y-4">
                        <div className="flex items-center justify-between">
                          <h2 className="text-2xl sm:text-3xl font-bold text-foreground">
                            {category}
                          </h2>
                        </div>

                        <Carousel
                          opts={{
                            align: "start",
                            loop: false,
                          }}
                          className="w-full"
                        >
                          <CarouselContent className="-ml-2 md:-ml-4">
                            {items.map((gratitude) => (
                              <CarouselItem
                                key={gratitude.id}
                                className="pl-2 md:pl-4 basis-full sm:basis-1/2 lg:basis-1/4"
                              >
                                <Card
                                  className="group cursor-pointer hover:shadow-2xl transition-all duration-300 hover:scale-[1.02] overflow-hidden border-2 hover:border-brand-primary/50 aspect-square"
                                  onClick={() => handleOpenPlayer(gratitude)}
                                >
                                  <CardContent className="p-0 h-full relative">
                                    <div className="absolute inset-0 overflow-hidden">
                                      {gratitude.image_url ? (
                                        <img
                                          src={gratitude.image_url}
                                          alt={gratitude.prompt}
                                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                                        />
                                      ) : (
                                        <div className="w-full h-full bg-gradient-to-br from-rose-500 via-pink-500 to-orange-400 opacity-80">
                                          <div className="w-full h-full flex items-center justify-center">
                                            <Heart className="w-16 h-16 text-white/30 fill-current" />
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                    
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
                                    
                                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10">
                                      <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-white/95 backdrop-blur-sm flex items-center justify-center shadow-2xl transform group-hover:scale-110 transition-transform">
                                        <Play className="w-8 h-8 md:w-10 md:h-10 text-brand-primary ml-1" fill="currentColor" />
                                      </div>
                                    </div>

                                    <div className="absolute top-3 left-3 right-3 flex items-start justify-between z-20">
                                      <Badge 
                                        variant="outline" 
                                        className="bg-white/95 text-gray-900 border-0 backdrop-blur-sm text-xs font-medium shadow-lg"
                                      >
                                        {category}
                                      </Badge>

                                      {gratitude.has_audio ? (
                                        <Badge className="bg-white/95 text-gray-900 border-0 backdrop-blur-sm gap-1.5 shadow-lg">
                                          <Volume2 className="w-3 h-3" />
                                          <span className="hidden sm:inline">Audio</span>
                                        </Badge>
                                      ) : (
                                        <Badge className="bg-white/95 text-gray-900 border-0 backdrop-blur-sm gap-1.5 shadow-lg">
                                          <BookOpen className="w-3 h-3" />
                                          <span className="hidden sm:inline">Text</span>
                                        </Badge>
                                      )}
                                    </div>

                                    <div className="absolute bottom-0 left-0 right-0 p-3 md:p-4 z-20">
                                      <h3 className="font-semibold text-white text-sm md:text-base line-clamp-2 leading-tight drop-shadow-lg mb-1.5">
                                        {gratitude.prompt}
                                      </h3>
                                      <div className="flex items-center justify-between">
                                        <p className="text-xs text-white/90 font-medium">
                                          2-5 Min
                                        </p>
                                      </div>
                                    </div>
                                  </CardContent>
                                </Card>
                              </CarouselItem>
                            ))}
                          </CarouselContent>
                          <div className="flex items-center justify-center gap-2 mt-4">
                            <CarouselPrevious className="relative left-0 translate-y-0" />
                            <CarouselNext className="relative right-0 translate-y-0" />
                          </div>
                        </Carousel>
                      </div>
                    ))
                  )}
                </>
              )}
            </div>
            </>
          )}
        </div>
      </div>

      {/* Floating Action Button - Fixed bottom right */}
      {user && activeView === "journal" && (
        <button
          onClick={() => {
            setEditingEntry(null);
            setEntryText("");
            setSelectedMood("grateful");
            setEntryTags("");
            setShowNewEntryDialog(true);
          }}
          className="fixed bottom-20 right-6 lg:bottom-8 lg:right-8 z-40 w-16 h-16 rounded-full bg-gradient-to-br from-brand-primary to-brand-secondary text-white shadow-2xl hover:shadow-3xl hover:scale-110 transition-all duration-300 flex items-center justify-center group"
          aria-label="Add new gratitude entry"
        >
          <Plus className="w-8 h-8 group-hover:rotate-90 transition-transform duration-300" />
        </button>
      )}

      {/* New/Edit Entry Dialog */}
      <Dialog open={showNewEntryDialog} onOpenChange={setShowNewEntryDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl">
              {editingEntry ? t('gratitude.editEntry', "Edit Gratitude Entry") : t('gratitude.newEntry', "New Gratitude Entry")}
            </DialogTitle>
            <DialogDescription>
              {t('gratitude.dialogDesc', "Take a moment to reflect on what you're grateful for today")}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-6 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">{t('home.howFeeling', "How are you feeling?")}</label>
              <div className="grid grid-cols-5 gap-2">
                {MOODS.map((mood) => {
                  const MoodIcon = mood.icon;
                  return (
                    <button
                      key={mood.value}
                      onClick={() => setSelectedMood(mood.value)}
                      className={`p-4 rounded-xl border-2 transition-all ${
                        selectedMood === mood.value
                          ? `bg-gradient-to-br ${mood.color} text-white border-transparent shadow-lg`
                          : "border-border hover:border-brand-primary/50 bg-background"
                      }`}
                    >
                      <MoodIcon className="w-6 h-6 mx-auto mb-1" />
                      <p className="text-xs font-medium">{mood.label}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">{t('gratitude.whatGratefulFor', "What are you grateful for today?")}</label>
              <Textarea
                placeholder={t('gratitude.placeholder', "Write your thoughts here... Take your time and be specific about what brings you gratitude today.")}
                value={entryText}
                onChange={(e) => setEntryText(e.target.value)}
                className="min-h-[200px] text-base leading-relaxed"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">{t('gratitude.tags', "Tags (optional)")}</label>
              <Input
                placeholder={t('gratitude.tagsPlaceholder', "family, health, career, friends (comma-separated)")}
                value={entryTags}
                onChange={(e) => setEntryTags(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                {t('gratitude.tagsHelp', "Tags help organize your entries into categories")}
              </p>
            </div>

            <div className="flex gap-3 pt-4">
              <Button
                onClick={handleSaveEntry}
                disabled={!entryText.trim() || savingEntry}
                className="flex-1 bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90"
              >
                {savingEntry ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    {t('common.save', "Saving...")}
                  </>
                ) : (
                  <>
                    <Heart className="w-4 h-4 mr-2" />
                    {editingEntry ? t('common.edit', "Update Entry") : t('common.save', "Save Entry")}
                  </>
                )}
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setShowNewEntryDialog(false);
                  setEditingEntry(null);
                }}
                disabled={savingEntry}
              >
                {t('common.cancel', "Cancel")}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Player */}
      {showPlayer && playerGratitude && (
        <ImmersiveMediaPlayer
          title={playerGratitude.prompt}
          subtitle={t('gratitude.practice', "GRATITUDE PRACTICE")}
          category={playerGratitude.category}
          coverImage={playerGratitude.image_url || undefined}
          audioUrl={playerGratitude.audio_url || undefined}
          isFavorited={currentIsFavorited}
          onFavoriteToggle={handlePlayerFavoriteToggle}
          onClose={handleClosePlayer}
          contentArray={gratitudePrompts}
          currentIndex={playerIndex}
          onNavigate={handleNavigate}
        />
      )}
    </AppLayout>
  );
}
