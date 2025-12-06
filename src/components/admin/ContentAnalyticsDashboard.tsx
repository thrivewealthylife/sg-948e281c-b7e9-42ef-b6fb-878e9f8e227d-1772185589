import { useState, useEffect } from "react";
import { contentAnalyticsService, type ContentType } from "@/services/contentAnalyticsService";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Minus,
  Eye,
  Play,
  CheckCircle,
  Star,
  Globe,
  AlertCircle,
  Database,
  Trash2,
  RefreshCw
} from "lucide-react";

interface DashboardData {
  total_content: number;
  total_views: number;
  total_plays: number;
  avg_completion_rate: number;
  top_languages: Array<{ language: string; count: number }>;
  recent_activity: number;
}

export function ContentAnalyticsDashboard() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [selectedType, setSelectedType] = useState<ContentType | 'all'>('all');
  const [dashboardData, setDashboardData] = useState<DashboardData>({
    total_content: 0,
    total_views: 0,
    total_plays: 0,
    avg_completion_rate: 0,
    top_languages: [],
    recent_activity: 0
  });

  useEffect(() => {
    loadDashboardData();
  }, [selectedType]);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const data = await contentAnalyticsService.getDashboardData(
        selectedType === 'all' ? undefined : selectedType
      );
      setDashboardData(data);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSeedTestData = async () => {
    try {
      setSeeding(true);
      
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;

      if (!token) {
        toast({
          title: "Authentication required",
          description: "Please log in to generate test data",
          variant: "destructive"
        });
        return;
      }

      const response = await fetch('/api/admin/seed-analytics', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          eventCount: 500,
          daysBack: 30
        })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to seed data');
      }

      toast({
        title: "Test data generated!",
        description: `Created ${result.stats.events_generated} analytics events across ${result.stats.content_items} content items`,
      });

      // Reload dashboard
      await loadDashboardData();
    } catch (error) {
      console.error('Seed error:', error);
      toast({
        title: "Failed to generate test data",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive"
      });
    } finally {
      setSeeding(false);
    }
  };

  const handleClearData = async (testOnly: boolean = true) => {
    const confirmMsg = testOnly
      ? "Clear test data only? Real user analytics will be preserved."
      : "⚠️ Clear ALL analytics data? This cannot be undone!";
    
    if (!confirm(confirmMsg)) return;

    try {
      setClearing(true);
      
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;

      if (!token) {
        toast({
          title: "Authentication required",
          variant: "destructive"
        });
        return;
      }

      const response = await fetch('/api/admin/clear-analytics', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          clearTestOnly: testOnly
        })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to clear data');
      }

      toast({
        title: testOnly ? "Test data cleared" : "All data cleared",
        description: `Removed ${result.deleted_events} analytics events`,
      });

      // Reload dashboard
      await loadDashboardData();
    } catch (error) {
      console.error('Clear error:', error);
      toast({
        title: "Failed to clear data",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive"
      });
    } finally {
      setClearing(false);
    }
  };

  const getLanguageFlag = (lang: string) => {
    const flags: Record<string, string> = {
      en: '🇺🇸',
      fr: '🇫🇷',
      es: '🇪🇸',
      ar: '🇸🇦'
    };
    return flags[lang] || '🌐';
  };

  const getLanguageName = (lang: string) => {
    const names: Record<string, string> = {
      en: 'English',
      fr: 'French',
      es: 'Spanish',
      ar: 'Arabic'
    };
    return names[lang] || lang;
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center py-8 text-muted-foreground">
            Loading analytics...
          </div>
        </CardContent>
      </Card>
    );
  }

  // Check if we have any data
  const hasData = dashboardData.total_views > 0 || dashboardData.total_plays > 0;

  return (
    <div className="space-y-6">
      {/* Admin Tools */}
      <Card className="border-2 border-purple-200 bg-purple-50 dark:bg-purple-950/20">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Database className="w-5 h-5 text-purple-600" />
                Analytics Test Tools
              </CardTitle>
              <CardDescription>Generate sample data to test the analytics dashboard</CardDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={loadDashboardData}
              disabled={loading}
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            <Button
              onClick={handleSeedTestData}
              disabled={seeding}
              className="gap-2"
            >
              {seeding ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                  Generating...
                </>
              ) : (
                <>
                  <Database className="w-4 h-4" />
                  Generate 500 Test Events
                </>
              )}
            </Button>

            <Button
              variant="outline"
              onClick={() => handleClearData(true)}
              disabled={clearing || !hasData}
              className="gap-2"
            >
              {clearing ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-current border-t-transparent" />
                  Clearing...
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4" />
                  Clear Test Data
                </>
              )}
            </Button>

            <Button
              variant="destructive"
              onClick={() => handleClearData(false)}
              disabled={clearing || !hasData}
              className="gap-2"
            >
              <Trash2 className="w-4 h-4" />
              Clear All Data
            </Button>
          </div>

          <p className="text-xs text-muted-foreground mt-3">
            💡 Generate test events to see the dashboard in action. Test data is tagged and can be cleared separately from real user analytics.
          </p>
        </CardContent>
      </Card>

      {/* Data Status Banner */}
      {!hasData && (
        <Card className="border-2 border-blue-200 bg-blue-50 dark:bg-blue-950/20">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
              <div>
                <h3 className="font-semibold text-blue-900 dark:text-blue-100">No Analytics Data Yet</h3>
                <p className="text-sm text-blue-700 dark:text-blue-300 mt-1">
                  Analytics tracking is active! Data will appear here once users start viewing and interacting with your content.
                  Click "Generate Test Events" above to see sample data.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Content Type Filter */}
      <Tabs value={selectedType} onValueChange={(v) => setSelectedType(v as ContentType | 'all')}>
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="all">All Content</TabsTrigger>
          <TabsTrigger value="meditation">Meditation</TabsTrigger>
          <TabsTrigger value="affirmation">Affirmation</TabsTrigger>
          <TabsTrigger value="gratitude">Gratitude</TabsTrigger>
          <TabsTrigger value="visualization">Visualization</TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Key Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Content */}
        <Card className="relative">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Content</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dashboardData.total_content}</div>
            <p className="text-xs text-muted-foreground">
              {dashboardData.recent_activity > 0 ? (
                <span className="text-green-600 dark:text-green-400">
                  {dashboardData.recent_activity} updated this week
                </span>
              ) : (
                <span>Across all types</span>
              )}
            </p>
          </CardContent>
          {hasData && (
            <div className="absolute top-2 right-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" title="Live data" />
            </div>
          )}
        </Card>

        {/* Total Views */}
        <Card className="relative">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Views</CardTitle>
            <Eye className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {hasData ? dashboardData.total_views.toLocaleString() : (
                <span className="text-muted-foreground">0</span>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              {hasData ? "Content impressions" : "Waiting for first view"}
            </p>
          </CardContent>
          {hasData && (
            <div className="absolute top-2 right-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" title="Live data" />
            </div>
          )}
        </Card>

        {/* Total Plays */}
        <Card className="relative">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Plays</CardTitle>
            <Play className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {hasData ? dashboardData.total_plays.toLocaleString() : (
                <span className="text-muted-foreground">0</span>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              {hasData ? "Audio/video playback" : "Waiting for first play"}
            </p>
          </CardContent>
          {hasData && (
            <div className="absolute top-2 right-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" title="Live data" />
            </div>
          )}
        </Card>

        {/* Completion Rate */}
        <Card className="relative">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completion Rate</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {hasData ? `${dashboardData.avg_completion_rate.toFixed(1)}%` : (
                <span className="text-muted-foreground">--</span>
              )}
            </div>
            <Progress 
              value={hasData ? dashboardData.avg_completion_rate : 0} 
              className="mt-2" 
            />
            <p className="text-xs text-muted-foreground mt-1">
              {hasData ? "Average across all content" : "No completion data yet"}
            </p>
          </CardContent>
          {hasData && (
            <div className="absolute top-2 right-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" title="Live data" />
            </div>
          )}
        </Card>
      </div>

      {/* Language Distribution */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Globe className="w-5 h-5" />
            Content by Language
          </CardTitle>
          <CardDescription>
            View distribution across translated languages
          </CardDescription>
        </CardHeader>
        <CardContent>
          {dashboardData.top_languages.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No language data available yet
            </div>
          ) : (
            <div className="space-y-4">
              {dashboardData.top_languages.map((lang, index) => {
                const percentage = (lang.count / dashboardData.total_views) * 100;
                return (
                  <div key={lang.language} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-2xl">{getLanguageFlag(lang.language)}</span>
                        <span className="font-medium">{getLanguageName(lang.language)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary">{lang.count} views</Badge>
                        <span className="text-sm text-muted-foreground">
                          {percentage.toFixed(1)}%
                        </span>
                      </div>
                    </div>
                    <Progress value={percentage} />
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Engagement Insights */}
      <Card>
        <CardHeader>
          <CardTitle>Engagement Insights</CardTitle>
          <CardDescription>
            Key performance indicators for your content
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div className="space-y-1">
                <p className="text-sm font-medium">View-to-Play Ratio</p>
                <p className="text-xs text-muted-foreground">
                  Percentage of views that result in playback
                </p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold">
                  {dashboardData.total_views > 0
                    ? ((dashboardData.total_plays / dashboardData.total_views) * 100).toFixed(1)
                    : 0}%
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div className="space-y-1">
                <p className="text-sm font-medium">Content Utilization</p>
                <p className="text-xs text-muted-foreground">
                  Average views per content item
                </p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold">
                  {dashboardData.total_content > 0
                    ? (dashboardData.total_views / dashboardData.total_content).toFixed(1)
                    : 0}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div className="space-y-1">
                <p className="text-sm font-medium">Multi-language Coverage</p>
                <p className="text-xs text-muted-foreground">
                  Languages with active content
                </p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold">
                  {dashboardData.top_languages.length} / 4
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}