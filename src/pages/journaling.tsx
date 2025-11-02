
import { useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ThemeSwitch } from "@/components/ThemeSwitch";
import { 
  BookOpen, 
  Home,
  Save,
  Sparkles,
  Search,
  Tag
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
  }, []);

  useEffect(() => {
    const autoSave = setTimeout(() => {
      if (currentEntry) {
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
      date: new Date().toLocaleDateString(),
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
      <header className="border-b border-white/20 bg-white/50 dark:bg-slate-900/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost" size="icon">
                <Home className="w-5 h-5" />
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <BookOpen className="w-6 h-6 text-teal-600" />
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">Journaling</h1>
            </div>
          </div>
          <ThemeSwitch />
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          <div className="grid lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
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
                  />
                  
                  <Textarea
                    placeholder="Write your thoughts freely..."
                    value={currentEntry}
                    onChange={(e) => setCurrentEntry(e.target.value)}
                    rows={12}
                    className="resize-none"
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
                          className="cursor-pointer"
                          onClick={() => toggleTag(tag)}
                        >
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button onClick={saveEntry} className="flex-1 bg-teal-600 hover:bg-teal-700">
                      <Save className="w-4 h-4 mr-2" />
                      Save Entry
                    </Button>
                    <Button variant="outline">
                      <Sparkles className="w-4 h-4 mr-2" />
                      AI Reflect
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="space-y-6">
              <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle>Past Entries</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <Input
                      placeholder="Search..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10"
                    />
                  </div>

                  <div className="space-y-3 max-h-[600px] overflow-y-auto">
                    {filteredEntries.length === 0 ? (
                      <p className="text-sm text-slate-500 text-center py-8">
                        No entries yet
                      </p>
                    ) : (
                      filteredEntries.map((entry) => (
                        <Card key={entry.id} className="hover:shadow-md transition-shadow cursor-pointer">
                          <CardContent className="p-4 space-y-2">
                            <div className="flex items-center justify-between">
                              <h4 className="font-semibold text-slate-900 dark:text-white">
                                {entry.title}
                              </h4>
                              <span className="text-xs text-slate-500">{entry.date}</span>
                            </div>
                            <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2">
                              {entry.content}
                            </p>
                            {entry.tags.length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                {entry.tags.map(tag => (
                                  <Badge key={tag} variant="secondary" className="text-xs">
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
      </main>
    </div>
  );
}
