
import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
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
    <AppLayout>
      <div className="p-6 pb-24 lg:pb-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Daily Gratitude</h1>
            <p className="text-muted-foreground mt-1">Cultivate appreciation and abundance mindset</p>
          </div>
          {entries.length > 0 && (
            <Button variant="outline">
              <Download className="w-4 h-4 mr-2" />
              Export Journal
            </Button>
          )}
        </div>

        <Card className="shadow-lg border-2 border-brand-primary/20">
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
              <p className="text-sm text-muted-foreground italic bg-muted/50 p-3 rounded-lg">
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
              <span className="text-sm text-muted-foreground">Mood:</span>
              {moods.map(mood => (
                <Button
                  key={mood.value}
                  size="sm"
                  variant={selectedMood === mood.value ? "default" : "outline"}
                  onClick={() => setSelectedMood(mood.value)}
                  className={selectedMood === mood.value ? "bg-brand-primary hover:opacity-90" : ""}
                >
                  {mood.emoji} {mood.label}
                </Button>
              ))}
            </div>

            <Button onClick={saveEntry} className="w-full bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white shadow-lg">
              <Plus className="w-4 h-4 mr-2" />
              Save Entry
            </Button>
          </CardContent>
        </Card>

        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold text-foreground">
            Gratitude Gallery ({entries.length})
          </h3>
        </div>

        <div className="grid gap-4">
          {entries.length === 0 ? (
            <Card>
              <CardContent className="p-12 text-center space-y-4">
                <Heart className="w-16 h-16 text-muted-foreground/30 mx-auto" />
                <div>
                  <p className="text-lg font-semibold text-foreground mb-2">
                    Start your gratitude journey today
                  </p>
                  <p className="text-muted-foreground">
                    Write your first entry above to begin cultivating appreciation
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : (
            entries.map((entry) => (
              <Card key={entry.id} className="group hover:shadow-lg transition-all duration-300">
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">{entry.date}</span>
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
                  <p className="text-foreground leading-relaxed">{entry.text}</p>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </AppLayout>
  );
}
