import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { 
  BookOpen,
  Plus,
  Trash2,
  Sparkles,
  Calendar,
  TrendingUp,
  ArrowLeft,
  Loader2,
  Image as ImageIcon,
  Palette,
  Mic,
  List,
  ListOrdered,
  Send,
  X,
  Search,
  Filter,
  Clock
} from "lucide-react";
import { useRouter } from "next/router";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { journalEntryService, JournalEntry } from "@/services/userContentService";
import { Input } from "@/components/ui/input";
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { MediaUploadInput } from "@/components/MediaUploadInput";
import { useToast } from "@/hooks/use-toast";
import { useI18n } from "@/contexts/I18nContext";

export default function JournalingPage() {
  const router = useRouter();
  const { user } = useUniversalAuth();
  const { toast } = useToast();
  const { t } = useI18n();
  
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [newEntry, setNewEntry] = useState("");
  const [showNewEntry, setShowNewEntry] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [totalCount, setTotalCount] = useState(0);

  // Search + filter state (match Gratitude)
  const [searchTerm, setSearchTerm] = useState("");
  const [filterMood, setFilterMood] = useState<string>("all");
  
  // New state for enhanced journaling features
  const [isListening, setIsListening] = useState(false);
  const [selectedBackground, setSelectedBackground] = useState("default");
  const [showPromptHelper, setShowPromptHelper] = useState(true);
  const [currentPromptKey, setCurrentPromptKey] = useState("");

  // Image state for new and edit flows
  const [newEntryImageUrl, setNewEntryImageUrl] = useState<string | null>(null);

  // Edit dialog state
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [editingEntry, setEditingEntry] = useState<JournalEntry | null>(null);
  const [editText, setEditText] = useState("");
  const [editImageUrl, setEditImageUrl] = useState<string | null>(null);

  // AI Writing Prompts keys
  const writingPromptKeys = [
    "gratitude",
    "challenge",
    "joy",
    "goals",
    "lesson",
    "smile",
    "feelings",
    "improve"
  ];

  // Background themes for entries
  const backgroundThemes = [
    { id: "default", name: t("journaling.backgrounds.default", "Default"), color: "bg-background" },
    { id: "calm", name: t("journaling.backgrounds.calm", "Calm"), color: "bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-950/20 dark:to-cyan-950/20" },
    { id: "warm", name: t("journaling.backgrounds.warm", "Warm"), color: "bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/20 dark:to-orange-950/20" },
    { id: "nature", name: t("journaling.backgrounds.nature", "Nature"), color: "bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20" },
    { id: "lavender", name: t("journaling.backgrounds.lavender", "Lavender"), color: "bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950/20 dark:to-pink-950/20" }
  ];

  // Helper to extract hashtags from entry content
  function extractTags(text: string): string[] {
    if (!text) return [];
    const matches = text.match(/#[\p{L}\p{N}_-]+/gu) || [];
    // Normalize: lower-case for grouping, keep with leading #
    return matches.map((t) => t.trim());
  }

  useEffect(() => {
    // Only load entries if user is authenticated
    if (user) {
      loadInitialData();
    } else if (user === null) {
      // User is explicitly not authenticated (not just loading)
      setIsLoading(false);
    }
    
    // Set random writing prompt when component mounts
    setCurrentPromptKey(writingPromptKeys[Math.floor(Math.random() * writingPromptKeys.length)]);
  }, [user]);

  const loadInitialData = async () => {
    if (!user) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      
      // Load first 20 entries and get total count in parallel
      const [entriesData, count] = await Promise.all([
        journalEntryService.getRecent(20),
        journalEntryService.getCount()
      ]);
      
      setEntries(entriesData || []);
      setTotalCount(count);
      setHasMore((entriesData?.length || 0) < count);
    } catch (error: any) {
      console.error("Error loading journal entries:", error);
      // Handle authentication errors gracefully
      if (error.message?.includes("Auth session missing") || error.message?.includes("JWT")) {
        setError(t("journaling.authRequired"));
      } else {
        setError(t("common.error"));
      }
      setEntries([]);
    } finally {
      setIsLoading(false);
    }
  };

  const loadMore = async () => {
    if (!user || isLoadingMore || !hasMore) return;

    try {
      setIsLoadingMore(true);
      const moreEntries = await journalEntryService.getAll({
        limit: 20,
        offset: entries.length
      });
      
      setEntries([...entries, ...(moreEntries || [])]);
      setHasMore((moreEntries?.length || 0) === 20);
    } catch (error) {
      console.error("Error loading more entries:", error);
    } finally {
      setIsLoadingMore(false);
    }
  };

  const addEntry = async () => {
    if (!newEntry.trim() || !user) return;
    
    try {
      // If user uploaded an image but didn't insert, append it at the end
      let finalContent = newEntry;
      if (newEntryImageUrl && !newEntry.includes(newEntryImageUrl)) {
        finalContent = `${newEntry}\n\n![Attached image](${newEntryImageUrl})`;
      }

      const entry: Omit<JournalEntry, "id" | "created_at" | "user_id"> = {
        content: finalContent,
        date: new Date().toISOString(),
        mood: "neutral"
      };
      
      const newEntryData = await journalEntryService.create(entry);
      setEntries([newEntryData, ...entries]);
      setNewEntry("");
      setShowNewEntry(false);
      setNewEntryImageUrl(null);
      toast({ title: t("journaling.entrySaved", "Entry Saved"), description: t("journaling.entryAdded", "Your new journal entry has been added.") });
    } catch (error: any) {
      console.error("Error adding entry:", error);
      if (error.message?.includes("Auth session missing") || error.message?.includes("JWT")) {
        alert("Your session has expired. Please sign in again.");
        router.push("/login");
      } else {
        alert("Failed to add journal entry. Please try again.");
      }
    }
  };

  const deleteEntry = async (id: string) => {
    if (!confirm(t("common.deleteConfirm", "Are you sure?"))) return;
    try {
      await journalEntryService.delete(id);
      setEntries(entries.filter(e => e.id !== id));
    } catch (error: any) {
      console.error("Error deleting entry:", error);
      if (error.message?.includes("Auth session missing") || error.message?.includes("JWT")) {
        alert("Your session has expired. Please sign in again.");
        router.push("/login");
      } else {
        alert("Failed to delete journal entry. Please try again.");
      }
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric"
    });
  };

  // Helper function to get cover images for journal entries based on date
  function getJournalCoverImage(dateString: string): string {
    const date = new Date(dateString);
    const dayOfMonth = date.getDate();
    
    const journalImages = [
      '1499209974431-9dddcece7f88', // Meditation/zen
      '1506126613408-eca07ce68773', // Nature/calm
      '1518531933037-91b2f5f229cc', // Sunrise/inspiration
      '1508672019048-805c876b67e2', // Peaceful water
      '1545389336-cf090694435e', // Contemplation
      '1506905925346-21bda4d32df4', // Growth/plants
      '1511632765486-a01980e01a18'  // Connection
    ];
    
    // Use day of month to select image (consistent for same date)
    return journalImages[dayOfMonth % journalImages.length];
  }

  const handleVoiceInput = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      alert(t("journaling.browserNotSupported", "Voice input is not supported in your browser. Please use Chrome, Edge, or Safari."));
      return;
    }

    if (isListening) {
      setIsListening(false);
      // Stop speech recognition
      return;
    }

    setIsListening(true);
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = router.locale || 'en-US'; // Use current locale

    recognition.onresult = (event: any) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      setNewEntry(prev => prev + ' ' + transcript);
    };

    recognition.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error);
      setIsListening(false);
      alert(t('journaling.voiceInputError', 'Voice input error. Please try again.'));
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.start();
  };

  const insertBulletList = () => {
    const cursorPos = (document.getElementById('journal-textarea') as HTMLTextAreaElement)?.selectionStart || newEntry.length;
    const before = newEntry.substring(0, cursorPos);
    const after = newEntry.substring(cursorPos);
    setNewEntry(before + '\n• ' + after);
  };

  const insertNumberedList = () => {
    const cursorPos = (document.getElementById('journal-textarea') as HTMLTextAreaElement)?.selectionStart || newEntry.length;
    const before = newEntry.substring(0, cursorPos);
    const after = newEntry.substring(cursorPos);
    setNewEntry(before + '\n1. ' + after);
  };

  const handleImageUpload = async () => {
    alert(t("journaling.featureComingSoon", "Image upload feature coming soon!"));
  };

  const getBackgroundClass = () => {
    return backgroundThemes.find(theme => theme.id === selectedBackground)?.color || "bg-background";
  };

  // Parse first markdown image from content
  function parseFirstImageUrl(text: string): string | null {
    const match = text.match(/!\[[^\]]*\]\((.*?)\)/);
    return match ? match[1] : null;
  }

  // Open edit dialog
  const openEditEntry = (entry: JournalEntry) => {
    setEditingEntry(entry);
    setEditText(entry.content);
    setEditImageUrl(parseFirstImageUrl(entry.content));
    setShowEditDialog(true);
  };

  const insertImageIntoEdit = (url: string) => {
    const textarea = document.getElementById("edit-textarea") as HTMLTextAreaElement | null;
    if (textarea) {
      const start = textarea.selectionStart ?? editText.length;
      const end = textarea.selectionEnd ?? editText.length;
      const before = editText.slice(0, start);
      const after = editText.slice(end);
      const toInsert = `\n\n![Attached image](${url})\n`;
      setEditText(before + toInsert + after);
      setTimeout(() => {
        textarea.focus();
        textarea.selectionStart = textarea.selectionEnd = (before + toInsert).length;
      }, 0);
    } else {
      setEditText((prev) => `${prev}\n\n![Attached image](${url})\n`);
    }
  };

  const insertImageIntoNew = (url: string) => {
    const textarea = document.getElementById("journal-textarea") as HTMLTextAreaElement | null;
    const toInsert = `\n\n![Attached image](${url})\n`;
    if (textarea) {
      const start = textarea.selectionStart ?? newEntry.length;
      const end = textarea.selectionEnd ?? newEntry.length;
      const before = newEntry.slice(0, start);
      const after = newEntry.slice(end);
      setNewEntry(before + toInsert + after);
      setTimeout(() => {
        textarea.focus();
        textarea.selectionStart = textarea.selectionEnd = (before + toInsert).length;
      }, 0);
    } else {
      setNewEntry((prev) => `${prev}${toInsert}`);
    }
  };

  const saveEditEntry = async () => {
    if (!editingEntry) return;
    try {
      const updated = await journalEntryService.update(editingEntry.id, { content: editText });
      setEntries((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
      toast({ title: t("journaling.entryUpdated", "Entry Updated"), description: t("journaling.changesSaved", "Your changes have been saved.") });
      setShowEditDialog(false);
      setEditingEntry(null);
      setEditText("");
      setEditImageUrl(null);
    } catch (error) {
      console.error("Error updating entry:", error);
      toast({ title: t("common.error", "Error"), description: t("journaling.updateFailed", "Failed to update entry"), variant: "destructive" });
    }
  };

  // Derived stats used for 4-up dashboard
  const oneWeekAgo = new Date();
  oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
  const entriesThisWeek = entries.filter((e) => new Date(e.date) >= oneWeekAgo).length;

  // Add mounted state for time-based calculations
  const [mounted, setMounted] = useState(false);
  
  useEffect(() => {
    setMounted(true);
  }, []);

  // Filtering logic (same approach as Gratitude)
  const filteredEntries = entries.filter((entry) => {
    const matchesSearch = searchTerm
      ? entry.content.toLowerCase().includes(searchTerm.toLowerCase())
      : true;
    const matchesMood = filterMood === "all" || entry.mood === filterMood;
    return matchesSearch && matchesMood;
  });

  // Categorize entries by tags (primary) or Month Year (fallback)
  const categorizedEntries = filteredEntries.reduce((acc, entry) => {
    const tags = extractTags(entry.content);
    let category = "";
    if (tags.length > 0) {
      // Use first tag (strip #, capitalize first letter)
      const raw = tags[0].replace(/^#/, "");
      category = raw.charAt(0).toUpperCase() + raw.slice(1);
    } else {
      // FIXED: Use ISO date parsing with explicit formatting to prevent hydration mismatch
      const d = new Date(entry.date);
      if (mounted) {
        category = d.toLocaleString("en-US", { month: "long", year: "numeric" });
      } else {
        // SSR fallback: use consistent ISO format
        const year = d.getFullYear();
        const month = d.toLocaleString("en-US", { month: "long", timeZone: "UTC" });
        category = `${month} ${year}`;
      }
    }
    if (!acc[category]) acc[category] = [];
    acc[category].push(entry);
    return acc;
  }, {} as Record<string, JournalEntry[]>);

  // Show loading state with skeleton
  if (isLoading) {
    return (
      <AppLayout hideTopMenu>
        <div className="p-6 pb-32 lg:pb-8 space-y-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.back()}
              className="hover:bg-muted rounded-lg p-1 -ml-1 transition-colors"
            >
              <ArrowLeft className="w-6 h-6 text-muted-foreground hover:text-foreground transition-colors" />
            </button>
            <div>
              <h1 className="text-3xl font-bold text-foreground">{t("journaling.title", "Journal")}</h1>
              <p className="text-muted-foreground text-sm mt-1">{t("journaling.subtitle", "Reflect on your thoughts")}</p>
            </div>
          </div>
          
          {/* Loading Skeleton */}
          <div className="grid sm:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="shadow-lg">
                <CardContent className="pt-6 text-center space-y-2">
                  <div className="w-12 h-12 rounded-xl bg-muted animate-pulse mx-auto"></div>
                  <div className="h-8 bg-muted animate-pulse rounded w-16 mx-auto"></div>
                  <div className="h-4 bg-muted animate-pulse rounded w-24 mx-auto"></div>
                </CardContent>
              </Card>
            ))}
          </div>
          
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="overflow-hidden">
                <div className="h-24 bg-muted animate-pulse"></div>
                <CardContent className="p-5 space-y-3">
                  <div className="h-4 bg-muted animate-pulse rounded w-24"></div>
                  <div className="h-16 bg-muted animate-pulse rounded"></div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </AppLayout>
    );
  }

  // Show error state or redirect to login
  if (!user || error?.includes("sign in")) {
    return (
      <AppLayout hideTopMenu>
        <div className="p-6 pb-32 lg:pb-8">
          <div className="flex items-center gap-3 mb-6">
            <button
              onClick={() => router.back()}
              className="hover:bg-muted rounded-lg p-1 -ml-1 transition-colors"
            >
              <ArrowLeft className="w-6 h-6 text-muted-foreground hover:text-foreground transition-colors" />
            </button>
            <div>
              <h1 className="text-3xl font-bold text-foreground">{t("journaling.title", "Journal")}</h1>
              <p className="text-muted-foreground text-sm mt-1">{t("journaling.subtitle", "Reflect on your thoughts")}</p>
            </div>
          </div>
          <Card className="border-2 border-dashed border-border">
            <CardContent className="p-12 text-center space-y-4">
              <BookOpen className="w-16 h-16 text-muted-foreground/30 mx-auto" />
              <div className="space-y-2">
                <h4 className="text-lg font-semibold text-foreground">{t("auth.signInRequired", "Authentication Required")}</h4>
                <p className="text-sm text-muted-foreground max-w-md mx-auto">
                  {t("journaling.authRequired", "Please sign in to access your journal")}
                </p>
              </div>
              <Button onClick={() => router.push("/login")} className="bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white">
                {t("auth.signIn", "Sign In")}
              </Button>
            </CardContent>
          </Card>
        </div>
      </AppLayout>
    );
  }

  // Show error state for other errors
  if (error) {
    return (
      <AppLayout hideTopMenu>
        <div className="p-6 pb-32 lg:pb-8">
          <div className="flex items-center gap-3 mb-6">
            <button
              onClick={() => router.back()}
              className="hover:bg-muted rounded-lg p-1 -ml-1 transition-colors"
            >
              <ArrowLeft className="w-6 h-6 text-muted-foreground hover:text-foreground transition-colors" />
            </button>
            <div>
              <h1 className="text-3xl font-bold text-foreground">{t("journaling.title", "Journal")}</h1>
              <p className="text-muted-foreground text-sm mt-1">{t("journaling.subtitle", "Reflect on your thoughts")}</p>
            </div>
          </div>
          <Card className="border-2 border-red-200 dark:border-red-800">
            <CardContent className="p-12 text-center space-y-4">
              <div className="text-red-600 dark:text-red-400 space-y-2">
                <p className="font-semibold">{error}</p>
              </div>
              <Button onClick={loadInitialData} variant="outline">
                {t("common.retry", "Try Again")}
              </Button>
            </CardContent>
          </Card>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout hideTopMenu>
      <div className="p-6 pb-32 lg:pb-8 space-y-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.back()}
            className="hover:bg-muted rounded-lg p-1 -ml-1 transition-colors"
          >
            <ArrowLeft className="w-6 h-6 text-muted-foreground hover:text-foreground transition-colors" />
          </button>
          <div>
            <h1 className="text-3xl font-bold text-foreground">{t("journaling.title", "Journal")}</h1>
            <p className="text-muted-foreground text-sm mt-1">{t("journaling.subtitle", "Reflect on your thoughts")}</p>
          </div>
        </div>

        {/* 4-up stats, same rules as Gratitude */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Card className="shadow-md hover:shadow-lg transition-shadow">
            <CardContent className="p-4 text-center space-y-1">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center mx-auto shadow-md">
                <BookOpen className="w-5 h-5 text-white" />
              </div>
              <p className="text-2xl font-bold text-foreground">{totalCount}</p>
              <p className="text-xs text-muted-foreground">{t("journaling.totalEntries", "Total Entries")}</p>
            </CardContent>
          </Card>

          <Card className="shadow-md hover:shadow-lg transition-shadow">
            <CardContent className="p-4 text-center space-y-1">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-400 to-pink-500 flex items-center justify-center mx-auto shadow-md">
                <Calendar className="w-5 h-5 text-white" />
              </div>
              <p className="text-2xl font-bold text-foreground">
                {mounted && entries.length > 0 ? Math.ceil((Date.now() - new Date(entries[entries.length - 1].date).getTime()) / (1000 * 60 * 60 * 24)) : 0}
              </p>
              <p className="text-xs text-muted-foreground">{t("journaling.daysJournaling", "Days Journaling")}</p>
            </CardContent>
          </Card>

          <Card className="shadow-md hover:shadow-lg transition-shadow">
            <CardContent className="p-4 text-center space-y-1">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center mx-auto shadow-md">
                <TrendingUp className="w-5 h-5 text-white" />
              </div>
              <p className="text-2xl font-bold text-foreground">{entriesThisWeek}</p>
              <p className="text-xs text-muted-foreground">{t("time.thisWeek", "This Week")}</p>
            </CardContent>
          </Card>

          <Card className="shadow-md hover:shadow-lg transition-shadow">
            <CardContent className="p-4 text-center space-y-1">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-yellow-400 to-amber-500 flex items-center justify-center mx-auto shadow-md">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <p className="text-2xl font-bold text-foreground">
                {entries.length > 0 ? Math.round(entries.reduce((sum, e) => sum + e.content.length, 0) / entries.length) : 0}
              </p>
              <p className="text-xs text-muted-foreground">{t("journaling.avgWords", "Avg Words")}</p>
            </CardContent>
          </Card>
        </div>

        {/* 4-up stats in single row - matching gratitude/affirmations format */}
        <div className="grid grid-cols-4 gap-3">
          <Card className="shadow-md hover:shadow-lg transition-shadow">
            <CardContent className="p-4 text-center space-y-1">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center mx-auto shadow-md">
                <BookOpen className="w-5 h-5 text-white" />
              </div>
              <p className="text-2xl font-bold text-foreground">{totalCount}</p>
              <p className="text-xs text-muted-foreground">{t("journaling.totalEntries", "Total Entries")}</p>
            </CardContent>
          </Card>

          <Card className="shadow-md hover:shadow-lg transition-shadow">
            <CardContent className="p-4 text-center space-y-1">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-400 to-pink-500 flex items-center justify-center mx-auto shadow-md">
                <Calendar className="w-5 h-5 text-white" />
              </div>
              <p className="text-2xl font-bold text-foreground">
                {mounted && entries.length > 0 ? Math.ceil((Date.now() - new Date(entries[entries.length - 1].date).getTime()) / (1000 * 60 * 60 * 24)) : 0}
              </p>
              <p className="text-xs text-muted-foreground">{t("journaling.daysJournaling", "Days Journaling")}</p>
            </CardContent>
          </Card>

          <Card className="shadow-md hover:shadow-lg transition-shadow">
            <CardContent className="p-4 text-center space-y-1">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center mx-auto shadow-md">
                <TrendingUp className="w-5 h-5 text-white" />
              </div>
              <p className="text-2xl font-bold text-foreground">{entriesThisWeek}</p>
              <p className="text-xs text-muted-foreground">{t("time.thisWeek", "This Week")}</p>
            </CardContent>
          </Card>

          <Card className="shadow-md hover:shadow-lg transition-shadow">
            <CardContent className="p-4 text-center space-y-1">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-yellow-400 to-amber-500 flex items-center justify-center mx-auto shadow-md">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <p className="text-2xl font-bold text-foreground">
                {entries.length > 0 ? Math.round(entries.reduce((sum, e) => sum + e.content.length, 0) / entries.length) : 0}
              </p>
              <p className="text-xs text-muted-foreground">{t("journaling.avgWords", "Avg Words")}</p>
            </CardContent>
          </Card>
        </div>

        <Button 
          onClick={() => {
            setShowNewEntry(!showNewEntry);
            if (!showNewEntry) {
              setCurrentPromptKey(writingPromptKeys[Math.floor(Math.random() * writingPromptKeys.length)]);
              setShowPromptHelper(true);
            }
          }}
          className="w-full bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white shadow-lg"
        >
          <Plus className="w-4 h-4 mr-2" />
          {t("journaling.newEntry", "New Entry")}
        </Button>

        {showNewEntry && (
          <Card className={`shadow-lg border-2 border-brand-primary/20 overflow-hidden transition-all ${getBackgroundClass()}`}>
            <CardHeader className="relative">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <BookOpen className="w-5 h-5" />
                  {t("journaling.newEntry", "New Entry")}
                </CardTitle>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    setShowNewEntry(false);
                    setNewEntry("");
                    setSelectedBackground("default");
                    setShowPromptHelper(true);
                  }}
                  className="h-8 w-8"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
              
              {/* AI Writing Prompt */}
              {showPromptHelper && !newEntry && (
                <div className="mt-4 p-4 rounded-lg bg-gradient-to-r from-brand-primary/10 to-brand-secondary/10 border border-brand-primary/20">
                  <div className="flex items-start gap-3">
                    <Sparkles className="w-5 h-5 text-brand-primary flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-foreground mb-1">{t("journaling.writingPrompt", "Writing Prompt")}</p>
                      <p className="text-sm text-muted-foreground">{t(`journaling.prompts.${currentPromptKey}`)}</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setCurrentPromptKey(writingPromptKeys[Math.floor(Math.random() * writingPromptKeys.length)])}
                      className="h-8 gap-2"
                    >
                      <Sparkles className="w-4 h-4" />
                      {t("journaling.newPrompt", "New Prompt")}
                    </Button>
                  </div>
                </div>
              )}
            </CardHeader>

            <CardContent className="space-y-4">
              <Textarea
                id="journal-textarea"
                placeholder={t("journaling.startWriting", "Start writing here...")}
                value={newEntry}
                onChange={(e) => setNewEntry(e.target.value)}
                rows={12}
                className="resize-none bg-transparent focus:bg-background/50 transition-colors"
              />

              {/* Image upload for new entry */}
              <div className="space-y-2">
                <MediaUploadInput
                  mediaType="image"
                  category="shorts"
                  currentUrl={newEntryImageUrl || undefined}
                  onUploadComplete={(url) => {
                    setNewEntryImageUrl(url);
                  }}
                  onRemove={() => setNewEntryImageUrl(null)}
                  label={t("journaling.attachImage", "Attach Image")}
                  description={t("journaling.uploadPhoto", "Upload Photo")}
                />
                {newEntryImageUrl && (
                  <div className="flex justify-end">
                    <Button variant="outline" size="sm" onClick={() => insertImageIntoNew(newEntryImageUrl!)} className="gap-2">
                      <ImageIcon className="w-4 h-4" />
                      {t("journaling.insertImage", "Insert Image")}
                    </Button>
                  </div>
                )}
              </div>

              {/* Bottom Toolbar with 4 Icons */}
              <div className="flex items-center justify-between border-t border-border pt-4">
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleImageUpload}
                    className="gap-2 h-9"
                    title={t("journaling.addImage", "Add Image")}
                  >
                    <ImageIcon className="w-4 h-4" />
                  </Button>

                  <div className="relative group">
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-2 h-9"
                      title={t("journaling.changeBackground", "Change Background")}
                    >
                      <Palette className="w-4 h-4" />
                    </Button>
                    {/* Background theme dropdown */}
                    <div className="absolute bottom-full left-0 mb-2 hidden group-hover:block bg-background border border-border rounded-lg shadow-lg p-2 min-w-[160px] z-10">
                      {backgroundThemes.map((theme) => (
                        <button
                          key={theme.id}
                          onClick={() => setSelectedBackground(theme.id)}
                          className={`w-full text-left px-3 py-2 rounded-md text-sm hover:bg-muted transition-colors flex items-center gap-2 ${
                            selectedBackground === theme.id ? 'bg-muted font-medium' : ''
                          }`}
                        >
                          <div className={`w-4 h-4 rounded ${theme.color} border border-border`}></div>
                          {theme.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleVoiceInput}
                    className={`gap-2 h-9 ${isListening ? 'bg-red-100 dark:bg-red-900/20 border-red-500' : ''}`}
                    title={isListening ? t("journaling.stopRecording", "Stop Recording") : t("journaling.voiceInput", "Voice Input")}
                  >
                    <Mic className={`w-4 h-4 ${isListening ? 'text-red-600 animate-pulse' : ''}`} />
                  </Button>

                  <div className="relative group">
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-2 h-9"
                      title={t("journaling.addList", "Add List")}
                    >
                      <List className="w-4 h-4" />
                    </Button>
                    {/* List format dropdown */}
                    <div className="absolute bottom-full left-0 mb-2 hidden group-hover:block bg-background border border-border rounded-lg shadow-lg p-2 min-w-[140px] z-10">
                      <button
                        onClick={insertBulletList}
                        className="w-full text-left px-3 py-2 rounded-md text-sm hover:bg-muted transition-colors flex items-center gap-2"
                      >
                        <List className="w-4 h-4" />
                        {t("journaling.bulletList", "Bullet List")}
                      </button>
                      <button
                        onClick={insertNumberedList}
                        className="w-full text-left px-3 py-2 rounded-md text-sm hover:bg-muted transition-colors flex items-center gap-2"
                      >
                        <ListOrdered className="w-4 h-4" />
                        {t("journaling.numberedList", "Numbered List")}
                      </button>
                    </div>
                  </div>
                </div>

                <Button 
                  onClick={addEntry} 
                  disabled={!newEntry.trim()}
                  className="bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white gap-2 h-9"
                >
                  <Send className="w-4 h-4" />
                  {t("common.saveEntry", "Save Entry")}
                </Button>
              </div>

              <p className="text-xs text-muted-foreground text-center">
                {isListening ? t("journaling.listening", "Listening...") : t("journaling.enhanceEntry", "Enhance your entry with media or voice")}
              </p>
            </CardContent>
          </Card>
        )}

        {/* Search and Filter (match Gratitude) */}
        {entries.length > 0 && (
          <Card className="shadow-lg">
            <CardContent className="p-4 space-y-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder={t("journaling.searchEntries", "Search entries...")}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Select value={filterMood} onValueChange={setFilterMood}>
                  <SelectTrigger className="w-full sm:w-[180px]">
                    <Filter className="w-4 h-4 mr-2" />
                    <SelectValue placeholder={t("journaling.filterByMood", "Filter by mood")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t("affirmations.allCategories", "All")}</SelectItem>
                    <SelectItem value="neutral">{t("journaling.moods.neutral", "Neutral")}</SelectItem>
                    <SelectItem value="happy">{t("journaling.moods.happy", "Happy")}</SelectItem>
                    <SelectItem value="sad">{t("journaling.moods.sad", "Sad")}</SelectItem>
                    <SelectItem value="reflective">{t("journaling.moods.reflective", "Reflective")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Categorized Entries with Carousels (same card/hover rules as Gratitude) */}
        <div className="space-y-8">
          {filteredEntries.length === 0 ? (
            <Card className="border-2 border-dashed border-border">
              <CardContent className="p-12 text-center space-y-4">
                <BookOpen className="w-16 h-16 text-muted-foreground/30 mx-auto" />
                <div className="space-y-2">
                  <h4 className="text-lg font-semibold text-foreground">
                    {entries.length === 0 ? t("journaling.startJourney", "Start Your Journey") : t("journaling.noMatches", "No Matches")}
                  </h4>
                  <p className="text-sm text-muted-foreground max-w-md mx-auto">
                    {entries.length === 0 
                      ? t("journaling.writeFirst", "Write your first entry to get started")
                      : t("journaling.adjustFilters", "Adjust your filters to see more results")}
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : (
            Object.entries(categorizedEntries).map(([category, items]) => (
              <div key={category} className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-bold text-foreground">
                    {category}
                    <Badge variant="secondary" className="text-xs ml-2">
                      {items.length}
                    </Badge>
                  </h2>
                </div>

                <Carousel
                  opts={{ align: "start", loop: false }}
                  className="w-full"
                >
                  <CarouselContent className="-ml-2 md:-ml-4">
                    {items.map((entry) => (
                      <CarouselItem
                        key={entry.id}
                        className="pl-2 md:pl-4 basis-full sm:basis-1/2 lg:basis-1/4"
                      >
                        <Card
                          className="group hover:shadow-xl transition-all h-full border-2 hover:border-brand-primary/30 overflow-hidden focus-ring cursor-pointer"
                          role="button"
                          tabIndex={0}
                          aria-label={mounted ? `Open journal entry from ${new Date(entry.date).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}` : `Open journal entry`}
                          onClick={() => openEditEntry(entry)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              openEditEntry(entry);
                            }
                          }}
                        >
                          <div className="relative h-28 overflow-hidden">
                            <img
                              src={`https://images.unsplash.com/photo-${getJournalCoverImage(entry.date)}?w=800&q=80&fit=crop`}
                              alt="Journal entry"
                              className="w-full h-full object-cover opacity-40 group-hover:opacity-60 group-hover:scale-110 transition-all duration-500"
                              loading="lazy"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-transparent"></div>
                          </div>

                          <CardContent className="p-4 -mt-14 relative z-10">
                            <div className="flex items-start gap-3">
                              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center flex-shrink-0 shadow-md">
                                <BookOpen className="w-5 h-5 text-white" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between gap-2 mb-1">
                                  <Badge variant="outline" className="text-xs">
                                    {mounted ? new Date(entry.date).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : new Date(entry.date).toISOString().slice(0, 10)}
                                  </Badge>
                                  <div className="flex items-center gap-1">
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      onClick={(e) => { e.stopPropagation(); deleteEntry(entry.id); }}
                                      className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-100 dark:hover:bg-red-900/20"
                                    >
                                      <Trash2 className="w-3.5 h-3.5 text-red-600" />
                                    </Button>
                                  </div>
                                </div>
                                <p className="text-sm text-foreground leading-relaxed line-clamp-4">
                                  {entry.content}
                                </p>

                                {/* Tag badges like Gratitude (derived from hashtags) */}
                                {(() => {
                                  const tags = extractTags(entry.content);
                                  return tags.length > 0 ? (
                                    <div className="flex flex-wrap gap-1.5 mt-3 pt-3 border-t">
                                      {tags.slice(0, 3).map((tag, idx) => (
                                        <Badge key={idx} variant="secondary" className="text-xs px-2 py-0">
                                          {tag.replace(/^#/, "")}
                                        </Badge>
                                      ))}
                                      {tags.length > 3 && (
                                        <Badge variant="secondary" className="text-xs px-2 py-0">
                                          +{tags.length - 3}
                                        </Badge>
                                      )}
                                    </div>
                                  ) : null;
                                })()}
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
        </div>

        {/* Load More Button under carousels */}
        {hasMore && entries.length > 0 && (
          <div className="flex justify-center pt-2">
            <Button
              onClick={loadMore}
              disabled={isLoadingMore}
              variant="outline"
              className="gap-2"
            >
              {isLoadingMore ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {t("common.loading", "Loading")}
                </>
              ) : (
                <>{t("common.loadMore", "Load More")}</>
              )}
            </Button>
          </div>
        )}

        {/* Edit Entry Dialog */}
        <Dialog open={showEditDialog} onOpenChange={(open) => {
          if (!open) {
            setEditingEntry(null);
            setEditText("");
            setEditImageUrl(null);
          }
          setShowEditDialog(open);
        }}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-2xl">{t("journaling.editEntry", "Edit Entry")}</DialogTitle>
              <DialogDescription>
                {t("journaling.updateThoughts", "Update your thoughts")}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <Textarea
                id="edit-textarea"
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                className="min-h-[220px]"
                placeholder={t("journaling.updateEntry", "Update entry text...")}
              />

              <div className="space-y-2">
                <MediaUploadInput
                  mediaType="image"
                  category="shorts"
                  currentUrl={editImageUrl || undefined}
                  onUploadComplete={(url) => {
                    setEditImageUrl(url);
                  }}
                  onRemove={() => setEditImageUrl(null)}
                  label={t("journaling.attachImage", "Attach Image")}
                  description={t("journaling.uploadPhoto", "Upload Photo")}
                />
                {editImageUrl && (
                  <div className="flex justify-end">
                    <Button variant="outline" size="sm" onClick={() => insertImageIntoEdit(editImageUrl!)} className="gap-2">
                      <ImageIcon className="w-4 h-4" />
                      {t("journaling.insertImage", "Insert Image")}
                    </Button>
                  </div>
                )}
              </div>

              <div className="flex gap-3 pt-2">
                <Button onClick={saveEditEntry} className="flex-1 bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90">
                  {t("common.saveChanges", "Save Changes")}
                </Button>
                <Button variant="outline" onClick={() => setShowEditDialog(false)}>
                  {t("common.cancel", "Cancel")}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        <Card className="shadow-lg bg-gradient-to-br from-brand-primary/10 to-brand-secondary/10 border-2 border-brand-primary/20">
          <CardContent className="p-6 space-y-3">
            <div className="flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-brand-primary flex-shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h4 className="font-semibold text-foreground">{t("journaling.journalingTips", "Tips")}</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• {t("journaling.tip1", "Write freely without judgment")}</li>
                  <li>• {t("journaling.tip2", "Focus on your feelings")}</li>
                  <li>• {t("journaling.tip3", "Try to write daily")}</li>
                  <li>• {t("journaling.tip4", "Review past entries")}</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Floating Action Button - Fixed bottom right */}
      {user && (
        <button
          onClick={() => {
            setShowNewEntry(true);
            setCurrentPromptKey(writingPromptKeys[Math.floor(Math.random() * writingPromptKeys.length)]);
            setShowPromptHelper(true);
            // Scroll to top where the new entry form will appear
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="fixed bottom-20 right-6 lg:bottom-8 lg:right-8 z-40 w-16 h-16 rounded-full bg-gradient-to-br from-brand-primary to-brand-secondary text-white shadow-2xl hover:shadow-3xl hover:scale-110 transition-all duration-300 flex items-center justify-center group"
          aria-label={t("journaling.newEntry", "New Entry")}
        >
          <Plus className="w-8 h-8 group-hover:rotate-90 transition-transform duration-300" />
        </button>
      )}
    </AppLayout>
  );
}