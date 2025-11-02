
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Navigation } from "@/components/Navigation";
import { 
  Brain, 
  Play, 
  Pause, 
  RotateCcw, 
  Clock,
  Flame,
  TrendingUp,
  Sparkles
} from "lucide-react";

export default function MeditationPage() {
  const [selectedDuration, setSelectedDuration] = useState(10);
  const [isPlaying, setIsPlaying] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(selectedDuration * 60);
  const [streak, setStreak] = useState(0);
  const [totalSessions, setTotalSessions] = useState(0);

  useEffect(() => {
    const savedStreak = localStorage.getItem("meditationStreak");
    const savedSessions = localStorage.getItem("totalSessions");
    if (savedStreak) setStreak(parseInt(savedStreak));
    if (savedSessions) setTotalSessions(parseInt(savedSessions));
  }, []);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isPlaying && timeRemaining > 0) {
      interval = setInterval(() => {
        setTimeRemaining(prev => {
          if (prev <= 1) {
            setIsPlaying(false);
            const newTotal = totalSessions + 1;
            const newStreak = streak + 1;
            setTotalSessions(newTotal);
            setStreak(newStreak);
            localStorage.setItem("totalSessions", newTotal.toString());
            localStorage.setItem("meditationStreak", newStreak.toString());
            return selectedDuration * 60;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isPlaying, timeRemaining, selectedDuration, totalSessions, streak]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const progress = ((selectedDuration * 60 - timeRemaining) / (selectedDuration * 60)) * 100;

  const meditations = [
    {
      title: "Morning Clarity",
      duration: "10 min",
      category: "Focus",
      description: "Start your day with clear intention and mindfulness",
      gradient: "from-blue-400 to-cyan-500"
    },
    {
      title: "Stress Release",
      duration: "15 min",
      category: "Relaxation",
      description: "Let go of tension and find inner peace",
      gradient: "from-purple-400 to-pink-500"
    },
    {
      title: "Abundance Meditation",
      duration: "20 min",
      category: "Manifestation",
      description: "Align with the frequency of wealth and prosperity",
      gradient: "from-amber-400 to-orange-500"
    },
    {
      title: "Deep Sleep",
      duration: "30 min",
      category: "Sleep",
      description: "Drift into peaceful, restorative sleep",
      gradient: "from-indigo-400 to-purple-500"
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-slate-950 dark:via-blue-950 dark:to-slate-900">
      <Navigation 
        title="Meditation" 
        icon={<div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center shadow-lg">
          <Brain className="w-5 h-5 text-white" />
        </div>}
      />

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="text-center space-y-4">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-blue-500/10 to-indigo-500/10 border border-blue-500/20">
              <Brain className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span className="text-sm font-medium text-blue-900 dark:text-blue-200">
                Guided Meditation
              </span>
            </div>
            <h2 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white">
              Find Your Inner Peace
            </h2>
            <p className="text-slate-600 dark:text-slate-300">
              Practice mindfulness with guided sessions
            </p>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm hover:shadow-lg transition-all">
              <CardContent className="pt-6 text-center">
                <Flame className="w-8 h-8 text-orange-500 mx-auto mb-2" />
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{streak}</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">Day Streak</p>
              </CardContent>
            </Card>
            <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm hover:shadow-lg transition-all">
              <CardContent className="pt-6 text-center">
                <TrendingUp className="w-8 h-8 text-green-500 mx-auto mb-2" />
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{totalSessions}</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">Sessions</p>
              </CardContent>
            </Card>
            <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm hover:shadow-lg transition-all">
              <CardContent className="pt-6 text-center">
                <Clock className="w-8 h-8 text-blue-500 mx-auto mb-2" />
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{totalSessions * 10}</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">Minutes</p>
              </CardContent>
            </Card>
          </div>

          <Card className="bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-2xl overflow-hidden relative">
            <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxjaXJjbGUgY3g9IjMwIiBjeT0iMzAiIHI9IjIiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLW9wYWNpdHk9Ii4xIi8+PC9nPjwvc3ZnPg==')] opacity-20"></div>
            <CardContent className="p-8 space-y-6 relative">
              <div className="text-center space-y-4">
                <div className="w-40 h-40 mx-auto rounded-full bg-white/10 backdrop-blur-xl flex items-center justify-center ring-8 ring-white/5">
                  <p className="text-5xl font-bold">{formatTime(timeRemaining)}</p>
                </div>
                <Progress value={progress} className="h-2 bg-white/20" />
              </div>

              <div className="flex justify-center gap-4">
                <Button
                  size="lg"
                  onClick={() => setIsPlaying(!isPlaying)}
                  className="bg-white text-blue-600 hover:bg-white/90 shadow-lg px-8"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="w-5 h-5 mr-2" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="w-5 h-5 mr-2" />
                      Start
                    </>
                  )}
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  onClick={() => {
                    setIsPlaying(false);
                    setTimeRemaining(selectedDuration * 60);
                  }}
                  className="border-white text-white hover:bg-white/10"
                >
                  <RotateCcw className="w-5 h-5 mr-2" />
                  Reset
                </Button>
              </div>

              <div className="flex justify-center gap-2">
                {[5, 10, 20].map(duration => (
                  <Button
                    key={duration}
                    size="sm"
                    variant={selectedDuration === duration ? "secondary" : "outline"}
                    onClick={() => {
                      setSelectedDuration(duration);
                      setTimeRemaining(duration * 60);
                      setIsPlaying(false);
                    }}
                    className={selectedDuration === duration 
                      ? "bg-white text-blue-600 hover:bg-white/90" 
                      : "border-white text-white hover:bg-white/10"
                    }
                  >
                    {duration} min
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>

          <div className="space-y-4">
            <h3 className="text-2xl font-bold text-slate-900 dark:text-white">
              Guided Sessions
            </h3>
            <div className="grid gap-4">
              {meditations.map((meditation, index) => (
                <Card key={index} className="group hover:shadow-xl transition-all duration-300 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${meditation.gradient} flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform`}>
                          <Sparkles className="w-6 h-6 text-white" />
                        </div>
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <h4 className="text-lg font-semibold text-slate-900 dark:text-white">
                              {meditation.title}
                            </h4>
                            <Badge variant="secondary" className="text-xs">{meditation.category}</Badge>
                          </div>
                          <p className="text-sm text-slate-600 dark:text-slate-400">
                            {meditation.description}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-500 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {meditation.duration}
                          </p>
                        </div>
                      </div>
                      <Button size="icon" className="bg-blue-600 hover:bg-blue-700 shadow-lg">
                        <Play className="w-5 h-5" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
