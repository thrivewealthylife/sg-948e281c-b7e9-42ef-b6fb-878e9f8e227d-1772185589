
import { useState, useEffect } from "react";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { userAnalyticsService } from "@/services/userAnalyticsService";
import type {
  DashboardStats,
  ActivityTimelineEntry,
  CategoryUsage,
  ProgressIndicator,
  UserInsight
} from "@/services/userAnalyticsService";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import {
  Flame,
  Activity,
  Clock,
  Target,
  TrendingUp,
  TrendingDown,
  Minus,
  Download,
  Share2,
  Calendar,
  Award,
  Sparkles,
  BarChart3,
  Zap,
  Heart,
  Brain,
  Star,
  Trophy
} from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import SEO from "@/components/SEO";

const iconMap: Record<string, any> = {
  Flame,
  Activity,
  Clock,
  Target,
  TrendingUp,
  Award,
  Sparkles,
  BarChart3,
  Zap,
  Heart,
  Brain,
  Star,
  Trophy
};

export default function StatsPage() {
  const { user } = useUniversalAuth();
  const [loading, setLoading] = useState(true);
  const [timelinePeriod, setTimelinePeriod] = useState<"daily" | "weekly" | "monthly">("weekly");
  const [mounted, setMounted] = useState(false);
  
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [timeline, setTimeline] = useState<ActivityTimelineEntry[]>([]);
  const [categories, setCategories] = useState<CategoryUsage[]>([]);
  const [progress, setProgress] = useState<ProgressIndicator[]>([]);
  const [insights, setInsights] = useState<UserInsight[]>([]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (user) {
      loadDashboardData();
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      loadTimeline();
    }
  }, [timelinePeriod, user]);

  const loadDashboardData = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const [statsData, categoriesData, progressData, insightsData] = await Promise.all([
        userAnalyticsService.getDashboardStats(user.id),
        userAnalyticsService.getCategoryUsage(user.id),
        userAnalyticsService.getProgressIndicators(user.id),
        userAnalyticsService.getPersonalizedInsights(user.id)
      ]);

      setStats(statsData);
      setCategories(categoriesData);
      setProgress(progressData);
      setInsights(insightsData);
    } catch (error) {
      console.error("Error loading dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadTimeline = async () => {
    if (!user) return;
    
    try {
      const timelineData = await userAnalyticsService.getActivityTimeline(user.id, timelinePeriod);
      setTimeline(timelineData);
    } catch (error) {
      console.error("Error loading timeline:", error);
    }
  };

  const handleExport = async () => {
    if (!user) return;
    
    try {
      const exportData = await userAnalyticsService.exportUserData(user.id);
      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `thrive-stats-${new Date().toISOString().split("T")[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error exporting data:", error);
    }
  };

  const handleShare = async () => {
    if (!stats) return;
    
    const shareText = `🌟 My Thrive Journey Stats 🌟\n\n` +
      `🔥 Current Streak: ${stats.currentStreak} days\n` +
      `📊 Total Activities: ${stats.totalActivities}\n` +
      `⏰ Time Invested: ${Math.floor(stats.totalMinutes / 60)}h ${stats.totalMinutes % 60}m\n` +
      `✅ Completion Rate: ${Math.round(stats.completionRate)}%\n\n` +
      `Join me on my transformation journey!`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: "My Thrive Journey Stats",
          text: shareText
        });
      } catch (error) {
        console.log("Share cancelled");
      }
    } else {
      navigator.clipboard.writeText(shareText);
      alert("Stats copied to clipboard!");
    }
  };

  if (!user) {
    return (
      <AppLayout>
        <SEO 
          title="Stats Dashboard - Thrive Wealthy Life"
          description="Track your progress and insights"
        />
        <div className="flex items-center justify-center min-h-screen">
          <Card className="max-w-md">
            <CardHeader>
              <CardTitle>Sign In Required</CardTitle>
              <CardDescription>Please sign in to view your stats dashboard</CardDescription>
            </CardHeader>
          </Card>
        </div>
      </AppLayout>
    );
  }

  if (loading) {
    return (
      <AppLayout>
        <SEO 
          title="Stats Dashboard - Thrive Wealthy Life"
          description="Track your progress and insights"
        />
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center space-y-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="text-muted-foreground">Loading your insights...</p>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <SEO 
        title="Stats Dashboard - Thrive Wealthy Life"
        description="Track your progress, view insights, and celebrate your growth journey"
      />
      
      <div className="container max-w-7xl mx-auto py-8 px-4 space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
              Your Journey Dashboard
            </h1>
            <p className="text-muted-foreground mt-2">
              Track your progress and celebrate your growth
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleExport} className="gap-2">
              <Download className="h-4 w-4" />
              Export
            </Button>
            <Button variant="outline" onClick={handleShare} className="gap-2">
              <Share2 className="h-4 w-4" />
              Share
            </Button>
          </div>
        </div>

        {/* Key Stats Grid */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="bg-gradient-to-br from-orange-50 to-red-50 dark:from-orange-950/20 dark:to-red-950/20 border-orange-200 dark:border-orange-900">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <Flame className="h-4 w-4 text-orange-500" />
                  Current Streak
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-orange-600 dark:text-orange-400">
                  {stats.currentStreak}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Longest: {stats.longestStreak} days
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-950/20 dark:to-cyan-950/20 border-blue-200 dark:border-blue-900">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <Activity className="h-4 w-4 text-blue-500" />
                  Total Activities
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-blue-600 dark:text-blue-400">
                  {stats.totalActivities}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {stats.activeDays} active days
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20 border-green-200 dark:border-green-900">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <Clock className="h-4 w-4 text-green-500" />
                  Time Invested
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-green-600 dark:text-green-400">
                  {Math.floor(stats.totalMinutes / 60)}h {stats.totalMinutes % 60}m
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {stats.totalMinutes} minutes total
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950/20 dark:to-pink-950/20 border-purple-200 dark:border-purple-900">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <Target className="h-4 w-4 text-purple-500" />
                  Completion Rate
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-purple-600 dark:text-purple-400">
                  {Math.round(stats.completionRate)}%
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {stats.favoriteCategory} is your top category
                </p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Insights Section */}
        {insights.length > 0 && (
          <Card className="border-2 border-dashed">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-yellow-500" />
                Personalized Insights
              </CardTitle>
              <CardDescription>
                Based on your activity patterns
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {insights.map((insight, index) => (
                  <div
                    key={index}
                    className={`p-4 rounded-lg border-l-4 ${
                      insight.type === "success"
                        ? "bg-green-50 dark:bg-green-950/20 border-green-500"
                        : insight.type === "warning"
                        ? "bg-yellow-50 dark:bg-yellow-950/20 border-yellow-500"
                        : insight.type === "tip"
                        ? "bg-blue-50 dark:bg-blue-950/20 border-blue-500"
                        : "bg-gray-50 dark:bg-gray-950/20 border-gray-500"
                    }`}
                  >
                    <h4 className="font-semibold mb-1">{insight.title}</h4>
                    <p className="text-sm text-muted-foreground mb-2">
                      {insight.message}
                    </p>
                    {insight.action && (
                      <Button variant="link" size="sm" className="h-auto p-0">
                        {insight.action} →
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Main Content Tabs */}
        <Tabs defaultValue="timeline" className="space-y-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="timeline">Activity Timeline</TabsTrigger>
            <TabsTrigger value="categories">Top Categories</TabsTrigger>
            <TabsTrigger value="progress">Progress & Milestones</TabsTrigger>
          </TabsList>

          {/* Activity Timeline */}
          <TabsContent value="timeline" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Activity Timeline</CardTitle>
                    <CardDescription>Your consistency at a glance</CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant={timelinePeriod === "daily" ? "default" : "outline"}
                      size="sm"
                      onClick={() => setTimelinePeriod("daily")}
                    >
                      Daily
                    </Button>
                    <Button
                      variant={timelinePeriod === "weekly" ? "default" : "outline"}
                      size="sm"
                      onClick={() => setTimelinePeriod("weekly")}
                    >
                      Weekly
                    </Button>
                    <Button
                      variant={timelinePeriod === "monthly" ? "default" : "outline"}
                      size="sm"
                      onClick={() => setTimelinePeriod("monthly")}
                    >
                      Monthly
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {timeline.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No activity in this period yet</p>
                    <p className="text-sm mt-2">Start a practice to see your timeline!</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {timeline.map((entry, index) => (
                      <div key={index} className="flex items-start gap-4 pb-4 border-b last:border-b-0">
                        <div className="flex flex-col items-center">
                          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                            <Calendar className="h-5 w-5 text-primary" />
                          </div>
                          {index < timeline.length - 1 && (
                            <div className="w-px h-8 bg-border my-2"></div>
                          )}
                        </div>
                        <div className="flex-1 pt-1">
                          <div className="flex items-center justify-between mb-1">
                            <p className="font-medium">
                              {mounted ? new Date(entry.date).toLocaleDateString("en-US", {
                                weekday: "short",
                                month: "short",
                                day: "numeric"
                              }) : "Loading..."}
                            </p>
                            <Badge variant="secondary">{entry.count} activities</Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">{entry.details}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Top Categories */}
          <TabsContent value="categories" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Top Categories & Questions</CardTitle>
                <CardDescription>What you practice most</CardDescription>
              </CardHeader>
              <CardContent>
                {categories.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <BarChart3 className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No category data yet</p>
                    <p className="text-sm mt-2">Complete some practices to see your preferences!</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {categories.map((category, index) => (
                      <div key={index} className="space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{category.category}</span>
                            {category.trend === "up" ? (
                              <TrendingUp className="h-4 w-4 text-green-500" />
                            ) : category.trend === "down" ? (
                              <TrendingDown className="h-4 w-4 text-red-500" />
                            ) : (
                              <Minus className="h-4 w-4 text-gray-500" />
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline">{category.count} uses</Badge>
                            <span className="text-xs text-muted-foreground">
                              Last: {mounted ? new Date(category.lastUsed).toLocaleDateString() : "Loading..."}
                            </span>
                          </div>
                        </div>
                        <Progress 
                          value={(category.count / categories[0].count) * 100} 
                          className="h-2"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Progress & Milestones */}
          <TabsContent value="progress" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {progress.map((indicator) => {
                const IconComponent = iconMap[indicator.icon] || Target;
                return (
                  <Card key={indicator.id}>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-lg">
                        <IconComponent 
                          className="h-5 w-5" 
                          style={{ color: indicator.color }}
                        />
                        {indicator.title}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex items-end justify-between">
                        <div>
                          <div className="text-3xl font-bold" style={{ color: indicator.color }}>
                            {indicator.current}
                          </div>
                          <p className="text-sm text-muted-foreground">of {indicator.target}</p>
                        </div>
                        <Badge 
                          variant="secondary"
                          className="text-lg px-3 py-1"
                          style={{ 
                            backgroundColor: `${indicator.color}20`,
                            color: indicator.color
                          }}
                        >
                          {Math.round(indicator.percentage)}%
                        </Badge>
                      </div>
                      <Progress 
                        value={indicator.percentage} 
                        className="h-3"
                        style={{
                          backgroundColor: `${indicator.color}20`
                        }}
                      />
                      {indicator.percentage >= 100 && (
                        <div className="flex items-center gap-2 text-sm text-green-600 dark:text-green-400">
                          <Trophy className="h-4 w-4" />
                          <span className="font-medium">Milestone achieved!</span>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </TabsContent>
        </Tabs>

        {/* Achievement Badges Section */}
        {stats && stats.currentStreak >= 7 && (
          <Card className="bg-gradient-to-r from-yellow-50 via-orange-50 to-red-50 dark:from-yellow-950/20 dark:via-orange-950/20 dark:to-red-950/20 border-2 border-yellow-300 dark:border-yellow-700">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="h-6 w-6 text-yellow-600" />
                Achievement Unlocked!
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-4">
                <div className="text-5xl">🏆</div>
                <div>
                  <h3 className="text-xl font-bold mb-1">Week Warrior</h3>
                  <p className="text-muted-foreground">
                    You've maintained a {stats.currentStreak}-day streak! Your commitment is inspiring.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
