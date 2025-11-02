
import { useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ThemeSwitch } from "@/components/ThemeSwitch";
import { 
  Brain, 
  Play, 
  Pause, 
  RotateCcw, 
  Home,
  Clock,
  Flame,
  TrendingUp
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
            setTotalSessions(newTotal);
            localStorage.setItem("totalSessions", newTotal.toString());
            return selectedDuration * 60;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isPlaying, timeRemaining, selectedDuration, totalSessions]);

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
      description: "Start your day with clear intention and mindfulness"
    },
    {
      title: "Stress Release",
      duration: "15 min",
      category: "Relaxation",
      description: "Let go of tension and find inner peace"
    },
    {
      title: "Abundance Meditation",
      duration: "20 min",
      category: "Manifestation",
      description: "Align with the frequency of wealth and prosperity"
    },
    {
      title: "Deep Sleep",
      duration: "30 min",
      category: "Sleep",
      description: "Drift into peaceful, restorative sleep"
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-slate-950 dark:via-blue-950 dark:to-slate-900">
      <header className="border-b border-white/20 bg-white/50 dark:bg-slate-900/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost" size="icon">
                <Home className="w-5 h-5" />
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <Brain className="w-6 h-6 text-blue-600" />
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">Meditation</h1>
            </div>
          </div>
          <ThemeSwitch />
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="text-center space-y-4">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-blue-500/10 to-indigo-500/10 border border-blue-500/20">
              <Brain className="w-4 h-4 text-blue-600" />
              <span className="text-sm font-medium text-blue-900 dark:text-blue-200">
                Guided Meditation
              </span>
            </div>
            <h2 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white">
              Find Your Inner Peace
            </h2>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
              <CardContent className="pt-6 text-center">
                <Flame className="w-8 h-8 text-orange-500 mx-auto mb-2" />
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{streak}</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">Day Streak</p>
              </CardContent>
            </Card>
            <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
              <CardContent className="pt-6 text-center">
                <TrendingUp className="w-8 h-8 text-green-500 mx-auto mb-2" />
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{totalSessions}</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">Sessions</p>
              </CardContent>
            </Card>
            <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
              <CardContent className="pt-6 text-center">
                <Clock className="w-8 h-8 text-blue-500 mx-auto mb-2" />
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{totalSessions * 10}</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">Minutes</p>
              </CardContent>
            </Card>
          </div>

          <Card className="bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-2xl">
            <CardContent className="p-8 space-y-6">
              <div className="text-center space-y-4">
                <div className="w-32 h-32 mx-auto rounded-full bg-white/10 backdrop-blur-xl flex items-center justify-center">
                  <p className="text-4xl font-bold">{formatTime(timeRemaining)}</p>
                </div>
                <Progress value={progress} className="h-2" />
              </div>

              <div className="flex justify-center gap-4">
                <Button
                  size="lg"
                  variant="secondary"
                  onClick={() => setIsPlaying(!isPlaying)}
                  className="bg-white text-blue-600 hover:bg-white/90"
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
                      ? "bg-white text-blue-600" 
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
                <Card key={index} className="group hover:shadow-lg transition-all bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <h4 className="text-lg font-semibold text-slate-900 dark:text-white">
                            {meditation.title}
                          </h4>
                          <Badge variant="secondary">{meditation.category}</Badge>
                        </div>
                        <p className="text-sm text-slate-600 dark:text-slate-400">
                          {meditation.description}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-500">
                          {meditation.duration}
                        </p>
                      </div>
                      <Button size="icon" className="bg-blue-600 hover:bg-blue-700">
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
