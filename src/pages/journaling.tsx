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
  X
} from "lucide-react";
import { useRouter } from "next/router";
import { useAuth } from "@/contexts/AuthContext";
import { journalEntryService, JournalEntry } from "@/services/userContentService";

export default function JournalingPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [newEntry, setNewEntry] = useState("");
  const [showNewEntry, setShowNewEntry] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  
  // New state for enhanced journaling features
  const [isListening, setIsListening] = useState(false);
  const [selectedBackground, setSelectedBackground] = useState("default");
  const [showPromptHelper, setShowPromptHelper] = useState(true);
  const [currentPrompt, setCurrentPrompt] = useState("");

  // AI Writing Prompts to help users
  const writingPrompts = [
    "What are you grateful for today?",
    "Describe a challenge you overcame recently...",
    "What brought you joy today?",
    "What are your goals for this week?",
    "Reflect on a lesson you learned...",
    "What made you smile today?",
    "How are you feeling right now and why?",
    "What's one thing you'd like to improve?"
  ];

  // Background themes for entries
  const backgroundThemes = [
    { id: "default", name: "Default", color: "bg-background" },
    { id: "calm", name: "Calm Blue", color: "bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-950/20 dark:to-cyan-950/20" },
    { id: "warm", name: "Warm Sunset", color: "bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/20 dark:to-orange-950/20" },
    { id: "nature", name: "Nature Green", color: "bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20" },
    { id: "lavender", name: "Lavender", color: "bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950/20 dark:to-pink-950/20" }
  ];

  useEffect(() => {
    // Only load entries if user is authenticated
    if (user) {
      loadInitialData();
    } else if (user === null) {
      // User is explicitly not authenticated (not just loading)
      setIsLoading(false);
    }
    
    // Set random writing prompt when component mounts
    setCurrentPrompt(writingPrompts[Math.floor(Math.random() * writingPrompts.length)]);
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
        setError("Please sign in to view your journal entries");
      } else {
        setError("Failed to load journal entries. Please try again.");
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
      const entry: Omit<JournalEntry, "id" | "created_at" | "user_id"> = {
        content: newEntry,
        date: new Date().toISOString(),
        mood: "neutral"
      };
      
      const newEntryData = await journalEntryService.create(entry);
      setEntries([newEntryData, ...entries]);
      setNewEntry("");
      setShowNewEntry(false);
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
    if (!confirm("Are you sure you want to delete this entry?")) return;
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
      alert("Voice input is not supported in your browser. Please use Chrome, Edge, or Safari.");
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
    recognition.lang = 'en-US';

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
      alert('Voice input error. Please try again.');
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
    // TODO: Implement image upload functionality
    alert("Image upload feature coming soon! You'll be able to add photos to your journal entries.");
  };

  const getBackgroundClass = () => {
    return backgroundThemes.find(theme => theme.id === selectedBackground)?.color || "bg-background";
  };

  // Show loading state with skeleton
  if (isLoading) {
    return (
      <AppLayout hideTopMenu>
        <div className="p-6 pb-24 lg:pb-6 space-y-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.back()}
              className="hover:bg-muted rounded-lg p-1 -ml-1 transition-colors"
            >
              <ArrowLeft className="w-6 h-6 text-muted-foreground hover:text-foreground transition-colors" />
            </button>
            <div>
              <h1 className="text-3xl font-bold text-foreground">Advanced Journaling</h1>
              <p className="text-muted-foreground text-sm mt-1">Express your thoughts with AI-powered insights</p>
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
        <div className="p-6 pb-24 lg:pb-6">
          <div className="flex items-center gap-3 mb-6">
            <button
              onClick={() => router.back()}
              className="hover:bg-muted rounded-lg p-1 -ml-1 transition-colors"
            >
              <ArrowLeft className="w-6 h-6 text-muted-foreground hover:text-foreground transition-colors" />
            </button>
            <div>
              <h1 className="text-3xl font-bold text-foreground">Advanced Journaling</h1>
              <p className="text-muted-foreground text-sm mt-1">Express your thoughts with AI-powered insights</p>
            </div>
          </div>
          <Card className="border-2 border-dashed border-border">
            <CardContent className="p-12 text-center space-y-4">
              <BookOpen className="w-16 h-16 text-muted-foreground/30 mx-auto" />
              <div className="space-y-2">
                <h4 className="text-lg font-semibold text-foreground">Authentication Required</h4>
                <p className="text-sm text-muted-foreground max-w-md mx-auto">
                  Please sign in to access your journal and start writing.
                </p>
              </div>
              <Button onClick={() => router.push("/login")} className="bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white">
                Sign In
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
        <div className="p-6 pb-24 lg:pb-6">
          <div className="flex items-center gap-3 mb-6">
            <button
              onClick={() => router.back()}
              className="hover:bg-muted rounded-lg p-1 -ml-1 transition-colors"
            >
              <ArrowLeft className="w-6 h-6 text-muted-foreground hover:text-foreground transition-colors" />
            </button>
            <div>
              <h1 className="text-3xl font-bold text-foreground">Advanced Journaling</h1>
              <p className="text-muted-foreground text-sm mt-1">Express your thoughts with AI-powered insights</p>
            </div>
          </div>
          <Card className="border-2 border-red-200 dark:border-red-800">
            <CardContent className="p-12 text-center space-y-4">
              <div className="text-red-600 dark:text-red-400 space-y-2">
                <p className="font-semibold">{error}</p>
              </div>
              <Button onClick={loadInitialData} variant="outline">
                Try Again
              </Button>
            </CardContent>
          </Card>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout hideTopMenu>
      <div className="p-6 pb-24 lg:pb-6 space-y-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.back()}
            className="hover:bg-muted rounded-lg p-1 -ml-1 transition-colors"
          >
            <ArrowLeft className="w-6 h-6 text-muted-foreground hover:text-foreground transition-colors" />
          </button>
          <div>
            <h1 className="text-3xl font-bold text-foreground">Advanced Journaling</h1>
            <p className="text-muted-foreground text-sm mt-1">Express your thoughts with AI-powered insights</p>
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <Card className="shadow-lg hover:shadow-xl transition-shadow">
            <CardContent className="pt-6 text-center space-y-2">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center mx-auto shadow-lg">
                <BookOpen className="w-6 h-6 text-white" />
              </div>
              <p className="text-3xl font-bold text-foreground">{totalCount}</p>
              <p className="text-sm text-muted-foreground">Total Entries</p>
            </CardContent>
          </Card>
          
          <Card className="shadow-lg hover:shadow-xl transition-shadow">
            <CardContent className="pt-6 text-center space-y-2">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-400 to-pink-500 flex items-center justify-center mx-auto shadow-lg">
                <Calendar className="w-6 h-6 text-white" />
              </div>
              <p className="text-3xl font-bold text-foreground">
                {entries.length > 0 ? Math.ceil((Date.now() - new Date(entries[entries.length - 1].date).getTime()) / (1000 * 60 * 60 * 24)) : 0}
              </p>
              <p className="text-sm text-muted-foreground">Days Journaling</p>
            </CardContent>
          </Card>
          
          <Card className="shadow-lg hover:shadow-xl transition-shadow">
            <CardContent className="pt-6 text-center space-y-2">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center mx-auto shadow-lg">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
              <p className="text-3xl font-bold text-foreground">
                {entries.length > 0 ? Math.round(entries.reduce((sum, e) => sum + e.content.length, 0) / entries.length) : 0}
              </p>
              <p className="text-sm text-muted-foreground">Avg. Words</p>
            </CardContent>
          </Card>
        </div>

        <Button 
          onClick={() => {
            setShowNewEntry(!showNewEntry);
            if (!showNewEntry) {
              setCurrentPrompt(writingPrompts[Math.floor(Math.random() * writingPrompts.length)]);
              setShowPromptHelper(true);
            }
          }}
          className="w-full bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white shadow-lg"
        >
          <Plus className="w-4 h-4 mr-2" />
          New Journal Entry
        </Button>

        {showNewEntry && (
          <Card className={`shadow-lg border-2 border-brand-primary/20 overflow-hidden transition-all ${getBackgroundClass()}`}>
            <CardHeader className="relative">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <BookOpen className="w-5 h-5" />
                  New Entry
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
                      <p className="text-sm font-medium text-foreground mb-1">Writing Prompt</p>
                      <p className="text-sm text-muted-foreground">{currentPrompt}</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setCurrentPrompt(writingPrompts[Math.floor(Math.random() * writingPrompts.length)])}
                      className="h-8 gap-2"
                    >
                      <Sparkles className="w-4 h-4" />
                      New
                    </Button>
                  </div>
                </div>
              )}
            </CardHeader>

            <CardContent className="space-y-4">
              <Textarea
                id="journal-textarea"
                placeholder="Start writing your thoughts... The AI prompt above can help inspire you!"
                value={newEntry}
                onChange={(e) => setNewEntry(e.target.value)}
                rows={12}
                className="resize-none bg-transparent focus:bg-background/50 transition-colors"
              />

              {/* Bottom Toolbar with 4 Icons */}
              <div className="flex items-center justify-between border-t border-border pt-4">
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleImageUpload}
                    className="gap-2 h-9"
                    title="Add image"
                  >
                    <ImageIcon className="w-4 h-4" />
                  </Button>

                  <div className="relative group">
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-2 h-9"
                      title="Change background"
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
                    title={isListening ? "Stop recording" : "Voice input"}
                  >
                    <Mic className={`w-4 h-4 ${isListening ? 'text-red-600 animate-pulse' : ''}`} />
                  </Button>

                  <div className="relative group">
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-2 h-9"
                      title="Add list"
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
                        Bullet List
                      </button>
                      <button
                        onClick={insertNumberedList}
                        className="w-full text-left px-3 py-2 rounded-md text-sm hover:bg-muted transition-colors flex items-center gap-2"
                      >
                        <ListOrdered className="w-4 h-4" />
                        Numbered List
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
                  Save Entry
                </Button>
              </div>

              <p className="text-xs text-muted-foreground text-center">
                {isListening ? 'Listening... Speak naturally and your words will appear above.' : 'Use the toolbar to enhance your journal entry with images, voice, and formatting.'}
              </p>
            </CardContent>
          </Card>
        )}

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-foreground">Your Journal</h3>
            {entries.length > 0 && (
              <Badge variant="secondary" className="gap-2">
                <BookOpen className="w-3 h-3" />
                {totalCount} Entries
              </Badge>
            )}
          </div>

          {entries.length === 0 ? (
            <Card className="border-2 border-dashed border-border">
              <CardContent className="p-12 text-center space-y-4">
                <BookOpen className="w-16 h-16 text-muted-foreground/30 mx-auto" />
                <div className="space-y-2">
                  <h4 className="text-lg font-semibold text-foreground">No entries yet</h4>
                  <p className="text-sm text-muted-foreground max-w-md mx-auto">
                    Start your journaling journey by writing your first entry. Express your thoughts, track your progress, and gain insights into your personal growth.
                  </p>
                </div>
                <Button 
                  onClick={() => setShowNewEntry(true)}
                  className="bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Write First Entry
                </Button>
              </CardContent>
            </Card>
          ) : (
            <>
              <div className="space-y-3">
                {entries.map((entry) => (
                  <Card key={entry.id} className="group hover:shadow-xl transition-all overflow-hidden">
                    {/* Optimized cover image with lazy loading */}
                    <div className="relative h-24 overflow-hidden bg-muted">
                      <img
                        src={`https://images.unsplash.com/photo-${getJournalCoverImage(entry.date)}?w=600&h=200&q=80&fit=crop`}
                        alt="Journal entry"
                        loading="lazy"
                        className="w-full h-full object-cover opacity-30 group-hover:opacity-50 transition-all duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-background via-background/90 to-transparent"></div>
                    </div>
                    <CardContent className="p-5 -mt-8 relative z-10 space-y-3">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="gap-1 bg-background/80 backdrop-blur-sm">
                              <Calendar className="w-3 h-3" />
                              {formatDate(entry.date)}
                            </Badge>
                          </div>
                          <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed line-clamp-3">
                            {entry.content}
                          </p>
                        </div>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => deleteEntry(entry.id)}
                          className="opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-100 dark:hover:bg-red-900/20 h-8 w-8 flex-shrink-0"
                        >
                          <Trash2 className="w-4 h-4 text-red-600" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
              
              {/* Load More Button */}
              {hasMore && (
                <div className="flex justify-center pt-4">
                  <Button
                    onClick={loadMore}
                    disabled={isLoadingMore}
                    variant="outline"
                    className="gap-2"
                  >
                    {isLoadingMore ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Loading...
                      </>
                    ) : (
                      <>Load More Entries</>
                    )}
                  </Button>
                </div>
              )}
            </>
          )}
        </div>

        <Card className="shadow-lg bg-gradient-to-br from-brand-primary/10 to-brand-secondary/10 border-2 border-brand-primary/20">
          <CardContent className="p-6 space-y-3">
            <div className="flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-brand-primary flex-shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h4 className="font-semibold text-foreground">Journaling Tips</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Write without judgment - let your thoughts flow freely</li>
                  <li>• Be honest and authentic with yourself</li>
                  <li>• Reflect on your emotions and experiences</li>
                  <li>• Track patterns and growth over time</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
