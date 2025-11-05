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
  Loader2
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

  useEffect(() => {
    // Only load entries if user is authenticated
    if (user) {
      loadInitialData();
    } else if (user === null) {
      // User is explicitly not authenticated (not just loading)
      setIsLoading(false);
    }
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
          onClick={() => setShowNewEntry(!showNewEntry)}
          className="w-full bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white shadow-lg"
        >
          <Plus className="w-4 h-4 mr-2" />
          New Journal Entry
        </Button>

        {showNewEntry && (
          <Card className="shadow-lg border-2 border-brand-primary/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="w-5 h-5" />
                New Entry
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Textarea
                placeholder="What's on your mind today? Write freely about your thoughts, feelings, and experiences..."
                value={newEntry}
                onChange={(e) => setNewEntry(e.target.value)}
                rows={8}
                className="resize-none"
              />
              <div className="flex gap-2">
                <Button 
                  onClick={addEntry} 
                  disabled={!newEntry.trim()}
                  className="flex-1 bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white"
                >
                  Save Entry
                </Button>
                <Button 
                  onClick={() => {
                    setShowNewEntry(false);
                    setNewEntry("");
                  }}
                  variant="outline"
                >
                  Cancel
                </Button>
              </div>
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
