import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  BookOpen, 
  Save,
  Sparkles,
  Search,
  Tag,
  Calendar,
  Trash2,
  Clock,
  ArrowLeft
} from "lucide-react";
import { useRouter } from "next/router";

interface JournalEntry {
  id: string;
  title: string;
  content: string;
  date: string;
  tags: string[];
  mood: string;
  wordCount: number;
}

export default function JournalingPage() {
  const router = useRouter();
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [currentEntry, setCurrentEntry] = useState("");
  const [currentTitle, setCurrentTitle] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [lastSaved, setLastSaved] = useState<Date | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem("journalEntries");
    if (saved) setEntries(JSON.parse(saved));
    
    const draft = localStorage.getItem("journalDraft");
    if (draft) {
      const parsed = JSON.parse(draft);
      setCurrentTitle(parsed.title || "");
      setCurrentEntry(parsed.content || "");
      setSelectedTags(parsed.tags || []);
    }
  }, []);

  useEffect(() => {
    const autoSave = setTimeout(() => {
      if (currentEntry || currentTitle) {
        localStorage.setItem("journalDraft", JSON.stringify({ 
          title: currentTitle, 
          content: currentEntry,
          tags: selectedTags 
        }));
        setLastSaved(new Date());
      }
    }, 2000);
    return () => clearTimeout(autoSave);
  }, [currentEntry, currentTitle, selectedTags]);

  const saveEntry = () => {
    if (!currentEntry.trim()) return;
    
    const entry: JournalEntry = {
      id: Date.now().toString(),
      title: currentTitle || "Untitled",
      content: currentEntry,
      date: new Date().toLocaleDateString("en-US", { 
        weekday: "short", 
        year: "numeric", 
        month: "short", 
        day: "numeric" 
      }),
      tags: selectedTags,
      mood: "reflective",
      wordCount: currentEntry.trim().split(/\s+/).length
    };
    
    const updated = [entry, ...entries];
    setEntries(updated);
    localStorage.setItem("journalEntries", JSON.stringify(updated));
    setCurrentEntry("");
    setCurrentTitle("");
    setSelectedTags([]);
    localStorage.removeItem("journalDraft");
    setLastSaved(null);
  };

  const deleteEntry = (id: string) => {
    const updated = entries.filter(e => e.id !== id);
    setEntries(updated);
    localStorage.setItem("journalEntries", JSON.stringify(updated));
  };

  const tagOptions = ["Mood", "Focus", "Insight", "Goal", "Challenge", "Growth"];

  const toggleTag = (tag: string) => {
    setSelectedTags(prev =>
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    );
  };

  const filteredEntries = entries.filter(entry =>
    entry.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
    entry.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    entry.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const wordCount = currentEntry.trim().split(/\s+/).filter(w => w).length;

  return (
    <AppLayout>
      <div className="p-6 pb-24 lg:pb-6 space-y-6">
        {/* Back button */}
        <Button
          variant="ghost"
          size="icon"
          className="hover:bg-muted"
          onClick={() => router.back()}
        >
          <ArrowLeft className="w-5 h-5" />
        </Button>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Advanced Journaling</h1>
            <p className="text-muted-foreground mt-1">Express your thoughts with AI-powered insights</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="gap-2">
              <BookOpen className="w-3 h-3" />
              {entries.length} Entries
            </Badge>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <Card className="shadow-lg border-2 border-brand-primary/20">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <BookOpen className="w-5 h-5" />
                    New Entry
                  </CardTitle>
                  {lastSaved && (
                    <Badge variant="outline" className="gap-1 text-xs">
                      <Clock className="w-3 h-3" />
                      Saved {lastSaved.toLocaleTimeString()}
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <Input
                  placeholder="Give your entry a title..."
                  value={currentTitle}
                  onChange={(e) => setCurrentTitle(e.target.value)}
                  className="text-lg font-semibold border-0 border-b rounded-none px-0 focus-visible:ring-0"
                />
                
                <Textarea
                  placeholder="Write your thoughts freely... Let your words flow without judgment. This is your safe space for reflection and growth."
                  value={currentEntry}
                  onChange={(e) => setCurrentEntry(e.target.value)}
                  rows={14}
                  className="resize-none text-base leading-relaxed"
                />

                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{wordCount} words</span>
                  <span>~{Math.ceil(wordCount / 200)} min read</span>
                </div>

                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground flex items-center gap-2">
                    <Tag className="w-4 h-4" />
                    Add tags to organize your thoughts
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {tagOptions.map(tag => (
                      <Badge
                        key={tag}
                        variant={selectedTags.includes(tag) ? "default" : "outline"}
                        className={`cursor-pointer transition-all ${
                          selectedTags.includes(tag) 
                            ? "bg-brand-primary hover:opacity-90" 
                            : "hover:bg-muted"
                        }`}
                        onClick={() => toggleTag(tag)}
                      >
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <Button 
                    onClick={saveEntry} 
                    disabled={!currentEntry.trim()}
                    className="flex-1 bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white shadow-lg"
                  >
                    <Save className="w-4 h-4 mr-2" />
                    Save Entry
                  </Button>
                  <Button 
                    variant="outline" 
                    className="gap-2"
                    disabled={!currentEntry.trim()}
                  >
                    <Sparkles className="w-4 h-4" />
                    AI Reflect
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-4">
            <Card className="shadow-lg sticky top-6">
              <CardHeader>
                <CardTitle className="flex items-center justify-between text-base">
                  <span>Past Entries</span>
                  <Badge variant="outline">{entries.length}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Search entries..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>

                <div className="space-y-3 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
                  {filteredEntries.length === 0 ? (
                    <div className="text-center py-12 space-y-3">
                      <BookOpen className="w-12 h-12 text-muted-foreground/30 mx-auto" />
                      <div>
                        <p className="text-sm font-medium text-foreground">
                          {searchQuery ? "No matching entries" : "Start your journal"}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {searchQuery ? "Try a different search" : "Your thoughts await"}
                        </p>
                      </div>
                    </div>
                  ) : (
                    filteredEntries.map((entry) => (
                      <Card key={entry.id} className="group hover:shadow-md transition-all cursor-pointer border-border hover:border-brand-primary/30">
                        <CardContent className="p-3 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="font-semibold text-sm text-foreground line-clamp-1">
                              {entry.title}
                            </h4>
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteEntry(entry.id);
                              }}
                              className="opacity-0 group-hover:opacity-100 transition-opacity h-6 w-6 hover:bg-red-100 dark:hover:bg-red-900/20"
                            >
                              <Trash2 className="w-3 h-3 text-red-600" />
                            </Button>
                          </div>
                          <p className="text-xs text-muted-foreground line-clamp-2">
                            {entry.content}
                          </p>
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-muted-foreground flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {entry.date}
                            </span>
                            <span className="text-muted-foreground">{entry.wordCount} words</span>
                          </div>
                          {entry.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1 pt-1">
                              {entry.tags.slice(0, 3).map(tag => (
                                <Badge key={tag} variant="secondary" className="text-xs px-1.5 py-0">
                                  {tag}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
