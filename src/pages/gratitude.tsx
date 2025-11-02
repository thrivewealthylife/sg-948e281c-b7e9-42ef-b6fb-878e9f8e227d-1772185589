
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Navigation } from "@/components/Navigation";
import { 
  Heart, 
  Plus,
  Sparkles,
  Calendar,
  Download,
  Trash2
} from "lucide-react";

interface GratitudeEntry {
  id: string;
  text: string;
  date: string;
  mood: string;
}

export default function GratitudePage() {
  const [entries, setEntries] = useState<GratitudeEntry[]>([]);
  const [newEntry, setNewEntry] = useState("");
  const [selectedMood, setSelectedMood] = useState("grateful");
  const [currentPrompt, setCurrentPrompt] = useState("");

  const prompts = [
    "What made you smile today?",
    "Who are you grateful for and why?",
    "What opportunity are you thankful for?",
    "What simple pleasure did you enjoy today?",
    "What challenge helped you grow today?",
    "What brought you peace of mind today?"
  ];

  const moods = [
    { value: "grateful", emoji: "🙏", label: "Grateful" },
    { value: "joyful", emoji: "😊", label: "Joyful" },
    { value: "peaceful", emoji: "😌", label: "Peaceful" },
    { value: "blessed", emoji: "✨", label: "Blessed" }
  ];

  useEffect(() => {
    const saved = localStorage.getItem("gratitudeEntries");
    if (saved) setEntries(JSON.parse(saved));
    setCurrentPrompt(prompts[Math.floor(Math.random() * prompts.length)]);
  }, []);

  const saveEntry = () => {
    if (!newEntry.trim()) return;
    
    const entry: GratitudeEntry = {
      id: Date.now().toString(),
      text: newEntry,
      date: new Date().toLocaleDateString("en-US", { 
        weekday: "long", 
        year: "numeric", 
        month: "long", 
        day: "numeric" 
      }),
      mood: selectedMood
    };
    
    const updated = [entry, ...entries];
    setEntries(updated);
    localStorage.setItem("gratitudeEntries", JSON.stringify(updated));
    setNewEntry("");
    setCurrentPrompt(prompts[Math.floor(Math.random() * prompts.length)]);
  };

  const deleteEntry = (id: string) => {
    const updated = entries.filter(e => e.id !== id);
    setEntries(updated);
    localStorage.setItem("gratitudeEntries", JSON.stringify(updated));
  };

  const generateNewPrompt = () => {
    setCurrentPrompt(prompts[Math.floor(Math.random() * prompts.length)]);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-50 via-pink-50 to-red-50 dark:from-slate-950 dark:via-rose-950 dark:to-slate-900">
      <Navigation 
        title="Gratitude" 
        icon={<div className="w-8 h-8 rounded-xl bg-gradient-to-br from-rose-400 to-red-500 flex items-center justify-center shadow-lg">
          <Heart className="w-5 h-5 text-white" />
        </div>}
      />

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="text-center space-y-4">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-rose-500/10 to-pink-500/10 border border-rose-500/20">
              <Heart className="w-4 h-4 text-rose-600 dark:text-rose-400" />
              <span className="text-sm font-medium text-rose-900 dark:text-rose-200">
                Daily Gratitude
              </span>
            </div>
            <h2 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white">
              Count Your Blessings
            </h2>
            <p className="text-slate-600 dark:text-slate-300">
              Cultivate appreciation and abundance mindset
            </p>
          </div>

          <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm shadow-xl">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Plus className="w-5 h-5" />
                  New Entry
                </span>
                <Button size="sm" variant="outline" onClick={generateNewPrompt}>
                  <Sparkles className="w-4 h-4 mr-2" />
                  New Prompt
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <p className="text-sm text-slate-600 dark:text-slate-400 italic bg-slate-50 dark:bg-slate-800/50 p-3 rounded-lg">
                  {currentPrompt}
                </p>
                <Textarea
                  placeholder="I'm grateful for..."
                  value={newEntry}
                  onChange={(e) => setNewEntry(e.target.value)}
                  rows={4}
                  className="resize-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm text-slate-600 dark:text-slate-400">Mood:</span>
                {moods.map(mood => (
                  <Button
                    key={mood.value}
                    size="sm"
                    variant={selectedMood === mood.value ? "default" : "outline"}
                    onClick={() => setSelectedMood(mood.value)}
                    className={selectedMood === mood.value ? "bg-rose-600 hover:bg-rose-700" : ""}
                  >
                    {mood.emoji} {mood.label}
                  </Button>
                ))}
              </div>

              <Button onClick={saveEntry} className="w-full bg-rose-600 hover:bg-rose-700 shadow-lg">
                <Plus className="w-4 h-4 mr-2" />
                Save Entry
              </Button>
            </CardContent>
          </Card>

          <div className="flex items-center justify-between">
            <h3 className="text-2xl font-bold text-slate-900 dark:text-white">
              Gratitude Gallery ({entries.length})
            </h3>
            {entries.length > 0 && (
              <Button variant="outline" size="sm">
                <Download className="w-4 h-4 mr-2" />
                Export
              </Button>
            )}
          </div>

          <div className="grid gap-4">
            {entries.length === 0 ? (
              <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
                <CardContent className="p-12 text-center space-y-4">
                  <Heart className="w-16 h-16 text-rose-300 mx-auto" />
                  <div>
                    <p className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
                      Start your gratitude journey today
                    </p>
                    <p className="text-slate-600 dark:text-slate-400">
                      Write your first entry above to begin cultivating appreciation
                    </p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              entries.map((entry) => (
                <Card key={entry.id} className="group hover:shadow-xl transition-all duration-300 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
                  <CardContent className="p-6 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-slate-400" />
                        <span className="text-sm text-slate-600 dark:text-slate-400">
                          {entry.date}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary">
                          {moods.find(m => m.value === entry.mood)?.emoji}{" "}
                          {moods.find(m => m.value === entry.mood)?.label}
                        </Badge>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => deleteEntry(entry.id)}
                          className="opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-100 dark:hover:bg-red-900/20"
                        >
                          <Trash2 className="w-4 h-4 text-red-600" />
                        </Button>
                      </div>
                    </div>
                    <p className="text-slate-900 dark:text-white leading-relaxed">
                      {entry.text}
                    </p>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
