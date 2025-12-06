import { useState, useEffect } from "react";
import { contentAnalyticsService, type ContentType } from "@/services/contentAnalyticsService";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
  Globe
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
  const [loading, setLoading] = useState(true);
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

  const getTrendIcon = (value: number) => {
    if (value > 0) return <TrendingUp className="w-4 h-4 text-green-600" />;
    if (value < 0) return <TrendingDown className="w-4 h-4 text-red-600" />;
    return <Minus className="w-4 h-4 text-gray-400" />;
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

  return (
    <div className="space-y-6">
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
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Content</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dashboardData.total_content}</div>
            <p className="text-xs text-muted-foreground">
              {dashboardData.recent_activity} updated this week
            </p>
          </CardContent>
        </Card>

        {/* Total Views */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Views</CardTitle>
            <Eye className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dashboardData.total_views.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              Across all content
            </p>
          </CardContent>
        </Card>

        {/* Total Plays */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Plays</CardTitle>
            <Play className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dashboardData.total_plays.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              Audio/video playback
            </p>
          </CardContent>
        </Card>

        {/* Completion Rate */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completion Rate</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dashboardData.avg_completion_rate.toFixed(1)}%</div>
            <Progress value={dashboardData.avg_completion_rate} className="mt-2" />
          </CardContent>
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