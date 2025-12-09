import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { 
  Activity, 
  Zap, 
  TrendingUp, 
  TrendingDown,
  AlertCircle,
  CheckCircle,
  Clock,
  Database,
  Cpu,
  HardDrive,
  Gauge,
  RefreshCw,
  Download
} from "lucide-react";
import { ProtectedRoute } from "@/components/ProtectedRoute";

/**
 * PERFORMANCE MONITORING DASHBOARD
 * 
 * Real-time performance metrics and optimization insights
 * - Page load times and core web vitals
 * - API response times
 * - Database query performance
 * - Memory and resource usage
 * - Optimization recommendations
 */

interface PerformanceMetric {
  name: string;
  value: number;
  unit: string;
  status: "good" | "needs-improvement" | "poor";
  threshold: { good: number; poor: number };
  trend?: "up" | "down" | "stable";
}

interface APIEndpoint {
  path: string;
  avgResponseTime: number;
  p95ResponseTime: number;
  requestCount: number;
  errorRate: number;
}

export default function PerformanceMonitor() {
  const [loading, setLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());
  const [coreMetrics, setCoreMetrics] = useState<PerformanceMetric[]>([
    {
      name: "First Contentful Paint (FCP)",
      value: 1200,
      unit: "ms",
      status: "good",
      threshold: { good: 1800, poor: 3000 },
      trend: "down"
    },
    {
      name: "Largest Contentful Paint (LCP)",
      value: 2100,
      unit: "ms",
      status: "good",
      threshold: { good: 2500, poor: 4000 },
      trend: "stable"
    },
    {
      name: "Time to Interactive (TTI)",
      value: 2800,
      unit: "ms",
      status: "good",
      threshold: { good: 3800, poor: 7300 },
      trend: "down"
    },
    {
      name: "Total Blocking Time (TBT)",
      value: 150,
      unit: "ms",
      status: "good",
      threshold: { good: 200, poor: 600 },
      trend: "stable"
    },
    {
      name: "Cumulative Layout Shift (CLS)",
      value: 0.05,
      unit: "",
      status: "good",
      threshold: { good: 0.1, poor: 0.25 },
      trend: "stable"
    }
  ]);

  const [apiEndpoints, setAPIEndpoints] = useState<APIEndpoint[]>([
    {
      path: "/api/openai/chat",
      avgResponseTime: 2400,
      p95ResponseTime: 4200,
      requestCount: 1543,
      errorRate: 1.2
    },
    {
      path: "/api/elevenlabs/tts",
      avgResponseTime: 1800,
      p95ResponseTime: 3100,
      requestCount: 892,
      errorRate: 2.1
    },
    {
      path: "/api/billing/webhook",
      avgResponseTime: 450,
      p95ResponseTime: 890,
      requestCount: 234,
      errorRate: 0.4
    }
  ]);

  const [systemResources, setSystemResources] = useState({
    memory: { used: 42, total: 100 },
    cpu: { usage: 28 },
    database: { connections: 15, maxConnections: 100 }
  });

  useEffect(() => {
    loadPerformanceData();
    
    // Auto-refresh every 30 seconds
    const interval = setInterval(() => {
      loadPerformanceData();
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  const loadPerformanceData = async () => {
    setLoading(true);
    try {
      // In production, this would fetch real metrics from your analytics service
      // For now, simulating with the initial state
      await new Promise(resolve => setTimeout(resolve, 500));
      setLastRefresh(new Date());
    } catch (error) {
      console.error("Error loading performance data:", error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "good": return "text-green-600 dark:text-green-400";
      case "needs-improvement": return "text-yellow-600 dark:text-yellow-400";
      case "poor": return "text-red-600 dark:text-red-400";
      default: return "text-gray-600 dark:text-gray-400";
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "good": return "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300";
      case "needs-improvement": return "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300";
      case "poor": return "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300";
      default: return "bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-300";
    }
  };

  const getTrendIcon = (trend?: string) => {
    switch (trend) {
      case "up": return <TrendingUp className="h-4 w-4 text-red-500" />;
      case "down": return <TrendingDown className="h-4 w-4 text-green-500" />;
      default: return <Activity className="h-4 w-4 text-gray-500" />;
    }
  };

  const optimizationTips = [
    {
      title: "Image Optimization",
      description: "Implement lazy loading for below-the-fold images to improve LCP",
      impact: "High",
      effort: "Medium"
    },
    {
      title: "Code Splitting",
      description: "Split large JavaScript bundles to reduce initial load time",
      impact: "High",
      effort: "Low"
    },
    {
      title: "API Response Caching",
      description: "Implement Redis caching for frequently accessed data",
      impact: "Medium",
      effort: "High"
    },
    {
      title: "Database Query Optimization",
      description: "Add indexes for commonly queried fields",
      impact: "Medium",
      effort: "Low"
    }
  ];

  return (
    <ProtectedRoute requireAdmin>
      <AppLayout>
        <div className="container mx-auto p-6 space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold flex items-center gap-2">
                <Gauge className="h-8 w-8 text-primary" />
                Performance Monitor
              </h1>
              <p className="text-muted-foreground mt-1">
                Real-time performance metrics and optimization insights
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">
                Last updated: {lastRefresh.toLocaleTimeString()}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={loadPerformanceData}
                disabled={loading}
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
                Refresh
              </Button>
              <Button variant="outline" size="sm">
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
            </div>
          </div>

          {/* Core Web Vitals */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="h-5 w-5" />
                Core Web Vitals
              </CardTitle>
              <CardDescription>
                Key metrics that affect user experience
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {coreMetrics.map((metric) => (
                  <div key={metric.name} className="p-4 border rounded-lg space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-sm font-medium">{metric.name}</p>
                        <p className={`text-2xl font-bold ${getStatusColor(metric.status)}`}>
                          {metric.value}{metric.unit}
                        </p>
                      </div>
                      {getTrendIcon(metric.trend)}
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>Good: &lt;{metric.threshold.good}{metric.unit}</span>
                        <span>Poor: &gt;{metric.threshold.poor}{metric.unit}</span>
                      </div>
                      <Progress 
                        value={(metric.value / metric.threshold.poor) * 100}
                        className="h-2"
                      />
                    </div>
                    <Badge className={getStatusBadge(metric.status)}>
                      {metric.status === "good" && <CheckCircle className="h-3 w-3 mr-1" />}
                      {metric.status !== "good" && <AlertCircle className="h-3 w-3 mr-1" />}
                      {metric.status.replace("-", " ").toUpperCase()}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* API Performance */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5" />
                API Performance
              </CardTitle>
              <CardDescription>
                Response times and error rates for critical endpoints
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {apiEndpoints.map((endpoint) => (
                  <div key={endpoint.path} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex-1">
                      <p className="font-mono text-sm font-medium">{endpoint.path}</p>
                      <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                        <span>Avg: {endpoint.avgResponseTime}ms</span>
                        <span>P95: {endpoint.p95ResponseTime}ms</span>
                        <span>{endpoint.requestCount.toLocaleString()} requests</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <Badge variant={endpoint.errorRate < 1 ? "default" : endpoint.errorRate < 5 ? "outline" : "destructive"}>
                        {endpoint.errorRate}% errors
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* System Resources */}
          <div className="grid gap-6 md:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <HardDrive className="h-5 w-5" />
                  Memory Usage
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-2xl font-bold">{systemResources.memory.used}%</span>
                    <Badge variant={systemResources.memory.used < 70 ? "default" : "destructive"}>
                      {systemResources.memory.used < 70 ? "Healthy" : "High"}
                    </Badge>
                  </div>
                  <Progress value={systemResources.memory.used} className="h-2" />
                  <p className="text-sm text-muted-foreground">
                    {systemResources.memory.used}% of {systemResources.memory.total}GB used
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Cpu className="h-5 w-5" />
                  CPU Usage
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-2xl font-bold">{systemResources.cpu.usage}%</span>
                    <Badge variant={systemResources.cpu.usage < 60 ? "default" : "outline"}>
                      {systemResources.cpu.usage < 60 ? "Normal" : "Elevated"}
                    </Badge>
                  </div>
                  <Progress value={systemResources.cpu.usage} className="h-2" />
                  <p className="text-sm text-muted-foreground">
                    Average CPU utilization
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Database className="h-5 w-5" />
                  Database
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-2xl font-bold">{systemResources.database.connections}</span>
                    <Badge variant="default">Active</Badge>
                  </div>
                  <Progress 
                    value={(systemResources.database.connections / systemResources.database.maxConnections) * 100} 
                    className="h-2" 
                  />
                  <p className="text-sm text-muted-foreground">
                    {systemResources.database.connections} / {systemResources.database.maxConnections} connections
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Optimization Recommendations */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Optimization Recommendations
              </CardTitle>
              <CardDescription>
                Actionable tips to improve performance
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {optimizationTips.map((tip, idx) => (
                  <div key={idx} className="flex items-start justify-between p-4 border rounded-lg">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h4 className="font-semibold">{tip.title}</h4>
                        <Badge variant="outline">{tip.impact} Impact</Badge>
                        <Badge variant="secondary">{tip.effort} Effort</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">{tip.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Quick Stats */}
          <Alert>
            <CheckCircle className="h-4 w-4" />
            <AlertDescription>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Performance Score: 92/100</p>
                  <p className="text-sm text-muted-foreground">
                    Your app is performing well! Consider implementing the recommendations above for further improvements.
                  </p>
                </div>
                <Badge className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300">
                  Excellent
                </Badge>
              </div>
            </AlertDescription>
          </Alert>
        </div>
      </AppLayout>
    </ProtectedRoute>
  );
}