
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Navigation } from "@/components/Navigation";
import { 
  BookOpen, 
  Save,
  Sparkles,
  Search,
  Tag,
  Calendar,
  Trash2
} from "lucide-react";

interface JournalEntry {
  id: string;
  title: string;
  content: string;
  date: string;
  tags: string[];
  mood: string;
}

export default function JournalingPage() {
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [currentEntry, setCurrentEntry] = useState("");
  const [currentTitle, setCurrentTitle] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const saved = localStorage.getItem("journalEntries");
    if (saved) setEntries(JSON.parse(saved));
    
    const draft = localStorage.getItem("journalDraft");
    if (draft) {
      const parsed = JSON.parse(draft);
      setCurrentTitle(parsed.title || "");
      setCurrentEntry(parsed.content || "");
    }
  }, []);

  useEffect(() => {
    const autoSave = setTimeout(() => {
      if (currentEntry || currentTitle) {
        localStorage.setItem("journalDraft", JSON.stringify({ title: currentTitle, content: currentEntry }));
      }
    }, 1000);
    return () => clearTimeout(autoSave);
  }, [currentEntry, currentTitle]);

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
      mood: "reflective"
    };
    
    const updated = [entry, ...entries];
    setEntries(updated);
    localStorage.setItem("journalEntries", JSON.stringify(updated));
    setCurrentEntry("");
    setCurrentTitle("");
    setSelectedTags([]);
    localStorage.removeItem("journalDraft");
  };

  const deleteEntry = (id: string) => {
    const updated = entries.filter(e => e.id !== id);
    setEntries(updated);
    localStorage.setItem("journalEntries", JSON.stringify(updated));
  };

  const tagOptions = ["Mood", "Focus Area", "Insight", "Goal", "Challenge", "Growth"];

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

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-cyan-50 to-blue-50 dark:from-slate-950 dark:via-teal-950 dark:to-slate-900">
      <Navigation 
        title="Journaling" 
        icon={<div className="w-8 h-8 rounded-xl bg-gradient-to-br from-teal-400 to-cyan-500 flex items-center justify-center shadow-lg">
          <BookOpen className="w-5 h-5 text-white" />
        </div>}
      />

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          <div className="grid lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <div className="text-center lg:text-left space-y-2">
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-teal-500/10 to-cyan-500/10 border border-teal-500/20">
                  <BookOpen className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  <span className="text-sm font-medium text-teal-900 dark:text-teal-200">
                    Free-Flow Journaling
                  </span>
                </div>
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white">
                  Express Your Thoughts
                </h2>
              </div>

              <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm shadow-xl">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>New Entry</CardTitle>
                    <Badge variant="secondary" className="text-xs">
                      Auto-saving
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Input
                    placeholder="Entry title..."
                    value={currentTitle}
                    onChange={(e) => setCurrentTitle(e.target.value)}
                    className="text-lg font-medium"
                  />
                  
                  <Textarea
                    placeholder="Write your thoughts freely... Let your words flow without judgment."
                    value={currentEntry}
                    onChange={(e) => setCurrentEntry(e.target.value)}
                    rows={12}
                    className="resize-none text-base leading-relaxed"
                  />

                  <div className="space-y-2">
                    <p className="text-sm text-slate-600 dark:text-slate-400 flex items-center gap-2">
                      <Tag className="w-4 h-4" />
                      Tags
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {tagOptions.map(tag => (
                        <Badge
                          key={tag}
                          variant={selectedTags.includes(tag) ? "default" : "outline"}
                          className={`cursor-pointer transition-all ${
                            selectedTags.includes(tag) 
                              ? "bg-teal-600 hover:bg-teal-700" 
                              : "hover:bg-teal-50 dark:hover:bg-teal-950/20"
                          }`}
                          onClick={() => toggleTag(tag)}
                        >
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button onClick={saveEntry} className="flex-1 bg-teal-600 hover:bg-teal-700 shadow-lg">
                      <Save className="w-4 h-4 mr-2" />
                      Save Entry
                    </Button>
                    <Button variant="outline" className="hover:bg-purple-50 dark:hover:bg-purple-950/20">
                      <Sparkles className="w-4 h-4 mr-2" />
                      AI Reflect
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="space-y-6">
              <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm shadow-xl sticky top-24">
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span>Past Entries</span>
                    <Badge variant="outline">{entries.length}</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <Input
                      placeholder="Search entries..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10"
                    />
                  </div>

                  <div className="space-y-3 max-h-[600px] overflow-y-auto pr-2">
                    {filteredEntries.length === 0 ? (
                      <div className="text-center py-12 space-y-2">
                        <BookOpen className="w-12 h-12 text-teal-300 mx-auto" />
                        <p className="text-sm text-slate-500">
                          {searchQuery ? "No matching entries" : "No entries yet"}
                        </p>
                      </div>
                    ) : (
                      filteredEntries.map((entry) => (
                        <Card key={entry.id} className="group hover:shadow-lg transition-all cursor-pointer bg-white dark:bg-slate-800">
                          <CardContent className="p-4 space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <h4 className="font-semibold text-slate-900 dark:text-white line-clamp-1">
                                {entry.title}
                              </h4>
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  deleteEntry(entry.id);
                                }}
                                className="opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-100 dark:hover:bg-red-900/20 h-6 w-6"
                              >
                                <Trash2 className="w-3 h-3 text-red-600" />
                              </Button>
                            </div>
                            <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2">
                              {entry.content}
                            </p>
                            <div className="flex items-center justify-between">
                              <span className="text-xs text-slate-500 flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                {entry.date}
                              </span>
                              {entry.tags.length > 0 && (
                                <div className="flex flex-wrap gap-1">
                                  {entry.tags.slice(0, 2).map(tag => (
                                    <Badge key={tag} variant="secondary" className="text-xs px-2 py-0">
                                      {tag}
                                    </Badge>
                                  ))}
                                </div>
                              )}
                            </div>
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
      </main>
    </div>
  );
}
