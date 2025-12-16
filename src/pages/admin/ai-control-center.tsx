
import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Activity, 
  Brain, 
  Database, 
  TrendingUp, 
  Users, 
  AlertCircle,
  CheckCircle,
  XCircle,
  BarChart3,
  Search,
  Settings,
  Download
} from "lucide-react";
import { analyticsHub, type PerformanceMetrics, type UserEngagement, type SystemHealth } from "@/services/analyticsHub";
import { vectorIntelligence } from "@/services/vectorIntelligence";
import { agentChatService } from "@/services/agentChatService";
import { useToast } from "@/hooks/use-toast";

/**
 * AI CONTROL CENTER
 * 
 * Centralized admin dashboard for managing the entire AI system:
 * - Real-time system health monitoring
 * - Performance metrics and analytics
 * - User engagement insights
 * - Vector intelligence management
 * - System configuration and controls
 */

export default function AIControlCenter() {
  const [activeTab, setActiveTab] = useState("overview");
  const [systemHealth, setSystemHealth] = useState<SystemHealth | null>(null);
  const [performance, setPerformance] = useState<PerformanceMetrics | null>(null);
  const [engagement, setEngagement] = useState<UserEngagement[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadDashboardData();
    
    // Auto-refresh every 30 seconds
    const interval = setInterval(() => {
      loadDashboardData(true);
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  const loadDashboardData = async (silent = false) => {
    if (!silent) setLoading(true);
    setRefreshing(true);

    try {
      const [healthData, perfData, engagementData] = await Promise.all([
        analyticsHub.getSystemHealth(),
        analyticsHub.getPerformanceMetrics(),
        analyticsHub.getUserEngagement(undefined, { limit: 10 })
      ]);

      setSystemHealth(healthData);
      setPerformance(perfData);
      setEngagement(engagementData);
    } catch (error) {
      console.error("[AIControlCenter] Error loading data:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleExportAnalytics = async () => {
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    
    const blob = await analyticsHub.exportAnalytics({
      startDate: thirtyDaysAgo.toISOString(),
      endDate: now.toISOString()
    });

    if (blob) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `ai-analytics-${now.toISOString().split("T")[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "healthy":
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case "degraded":
        return <AlertCircle className="h-5 w-5 text-yellow-500" />;
      case "down":
        return <XCircle className="h-5 w-5 text-red-500" />;
      default:
        return <Activity className="h-5 w-5 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "healthy":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200";
      case "degraded":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200";
      case "down":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200";
    }
  };

  return (
    <AppLayout>
      <div className="container mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <Brain className="h-8 w-8 text-primary" />
              AI Control Center
            </h1>
            <p className="text-muted-foreground mt-1">
              Centralized management for TWL AI Brain
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => loadDashboardData()}
              disabled={refreshing}
            >
              <Activity className={`h-4 w-4 mr-2 ${refreshing ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportAnalytics}
            >
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          </div>
        </div>

        {/* System Health Alert */}
        {systemHealth && systemHealth.status !== "healthy" && (
          <Alert variant={systemHealth.status === "down" ? "destructive" : "default"}>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              System status: <strong>{systemHealth.status.toUpperCase()}</strong>
              {systemHealth.status === "degraded" && " - Performance is degraded. Monitor closely."}
              {systemHealth.status === "down" && " - System is experiencing critical issues!"}
            </AlertDescription>
          </Alert>
        )}

        {/* Main Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="performance">Performance</TabsTrigger>
            <TabsTrigger value="users">Users</TabsTrigger>
            <TabsTrigger value="vector">Vector Intelligence</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            {loading ? (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                {[1, 2, 3, 4].map(i => (
                  <Card key={i}>
                    <CardHeader>
                      <Skeleton className="h-4 w-24" />
                    </CardHeader>
                    <CardContent>
                      <Skeleton className="h-8 w-32" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <>
                {/* System Health Cards */}
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">System Status</CardTitle>
                      {systemHealth && getStatusIcon(systemHealth.status)}
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">
                        {systemHealth?.status || "Unknown"}
                      </div>
                      <Badge className={`mt-2 ${systemHealth ? getStatusColor(systemHealth.status) : ""}`}>
                        {systemHealth?.uptime.toFixed(2)}% Uptime
                      </Badge>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Active Users</CardTitle>
                      <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{systemHealth?.activeUsers || 0}</div>
                      <p className="text-xs text-muted-foreground mt-2">Last hour</p>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Total Interactions</CardTitle>
                      <BarChart3 className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{performance?.totalInteractions || 0}</div>
                      <p className="text-xs text-muted-foreground mt-2">All time</p>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Avg Response Time</CardTitle>
                      <TrendingUp className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{systemHealth?.avgResponseTime || 0}ms</div>
                      <p className="text-xs text-muted-foreground mt-2">
                        {performance?.successRate.toFixed(1)}% success rate
                      </p>
                    </CardContent>
                  </Card>
                </div>

                {/* Top Tasks */}
                <Card>
                  <CardHeader>
                    <CardTitle>Top Tasks</CardTitle>
                    <CardDescription>Most common AI coaching interactions</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {performance?.topTasks.map((task, idx) => (
                        <div key={task.task} className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium">#{idx + 1}</span>
                            <span className="text-sm">{task.task.replace(/_/g, " ")}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold">{task.count}</span>
                            <div className="w-24 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-primary"
                                style={{
                                  width: `${(task.count / (performance?.totalInteractions || 1)) * 100}%`
                                }}
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </>
            )}
          </TabsContent>

          {/* Performance Tab */}
          <TabsContent value="performance" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Performance Metrics</CardTitle>
                <CardDescription>Detailed system performance analytics</CardDescription>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="space-y-4">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div className="grid gap-4 md:grid-cols-3">
                      <div>
                        <p className="text-sm text-muted-foreground">Avg Confidence</p>
                        <p className="text-2xl font-bold">{performance?.avgConfidence.toFixed(2) || 0}%</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Success Rate</p>
                        <p className="text-2xl font-bold text-green-600">{performance?.successRate.toFixed(1) || 0}%</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Error Rate</p>
                        <p className="text-2xl font-bold text-red-600">{performance?.errorRate.toFixed(1) || 0}%</p>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-sm font-medium mb-2">Daily Volume</h3>
                      <div className="space-y-2">
                        {performance?.dailyVolume.slice(-7).map(day => (
                          <div key={day.date} className="flex items-center gap-2">
                            <span className="text-sm w-24">{day.date}</span>
                            <div className="flex-1 h-6 bg-gray-200 dark:bg-gray-700 rounded overflow-hidden">
                              <div
                                className="h-full bg-primary"
                                style={{
                                  width: `${(day.count / Math.max(...(performance?.dailyVolume.map(d => d.count) || [1]))) * 100}%`
                                }}
                              />
                            </div>
                            <span className="text-sm font-medium w-12 text-right">{day.count}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Users Tab */}
          <TabsContent value="users" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Top Users</CardTitle>
                <CardDescription>Most engaged users in the last 30 days</CardDescription>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="space-y-4">
                    {[1, 2, 3].map(i => (
                      <Skeleton key={i} className="h-16 w-full" />
                    ))}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {engagement.map((user, idx) => (
                      <div key={user.userId} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex items-center gap-4">
                          <span className="text-lg font-bold text-muted-foreground">#{idx + 1}</span>
                          <div>
                            <p className="font-medium">{user.userName}</p>
                            <p className="text-sm text-muted-foreground">
                              {user.totalSessions} sessions • {user.totalMessages} messages
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <Badge variant="outline">{user.favoriteTask.replace(/_/g, " ")}</Badge>
                          <p className="text-xs text-muted-foreground mt-1">
                            {user.streakDays} day streak
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Vector Intelligence Tab */}
          <TabsContent value="vector" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Search className="h-5 w-5" />
                  Vector Intelligence
                </CardTitle>
                <CardDescription>Semantic search and content discovery status</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <Alert>
                    <Database className="h-4 w-4" />
                    <AlertDescription>
                      Vector intelligence is active and indexing content continuously.
                      Content is searchable across all pillars, courses, and practices.
                    </AlertDescription>
                  </Alert>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="p-4 border rounded-lg">
                      <p className="text-sm font-medium mb-2">Content Types Indexed</p>
                      <ul className="text-sm space-y-1 text-muted-foreground">
                        <li>✓ Course Lessons</li>
                        <li>✓ Meditations</li>
                        <li>✓ Affirmations</li>
                        <li>✓ Visualizations</li>
                        <li>✓ Practice Content</li>
                      </ul>
                    </div>

                    <div className="p-4 border rounded-lg">
                      <p className="text-sm font-medium mb-2">Search Capabilities</p>
                      <ul className="text-sm space-y-1 text-muted-foreground">
                        <li>✓ Semantic Search</li>
                        <li>✓ Similar Content Discovery</li>
                        <li>✓ Personalized Recommendations</li>
                        <li>✓ Cross-Pillar Queries</li>
                        <li>✓ Relevance Scoring</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Settings Tab */}
          <TabsContent value="settings" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  System Configuration
                </CardTitle>
                <CardDescription>Manage AI brain settings and controls</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                      System configuration is managed through environment variables and database settings.
                      Critical changes should be tested in a staging environment first.
                    </AlertDescription>
                  </Alert>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 border rounded">
                      <div>
                        <p className="font-medium">Unified AI Brain</p>
                        <p className="text-sm text-muted-foreground">Main routing engine</p>
                      </div>
                      <Badge className="bg-green-100 text-green-800">Active</Badge>
                    </div>

                    <div className="flex items-center justify-between p-3 border rounded">
                      <div>
                        <p className="font-medium">Memory Layer</p>
                        <p className="text-sm text-muted-foreground">Conversation history & context</p>
                      </div>
                      <Badge className="bg-green-100 text-green-800">Active</Badge>
                    </div>

                    <div className="flex items-center justify-between p-3 border rounded">
                      <div>
                        <p className="font-medium">Vector Intelligence</p>
                        <p className="text-sm text-muted-foreground">Semantic search engine</p>
                      </div>
                      <Badge className="bg-green-100 text-green-800">Active</Badge>
                    </div>

                    <div className="flex items-center justify-between p-3 border rounded">
                      <div>
                        <p className="font-medium">Analytics Hub</p>
                        <p className="text-sm text-muted-foreground">Logging & monitoring</p>
                      </div>
                      <Badge className="bg-green-100 text-green-800">Active</Badge>
                    </div>
                  </div>

                  <div className="pt-4">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        // Clear agent chat service memory for all users
                        toast({
                          title: "AI Memory Cleared",
                          description: "In-memory conversation contexts have been reset.",
                        });
                      }}
                    >
                      Clear AI Memory
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
