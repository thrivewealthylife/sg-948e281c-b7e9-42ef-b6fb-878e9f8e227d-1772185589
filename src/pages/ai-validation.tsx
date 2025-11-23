import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/contexts/AuthContext";
import { noemAiService, UserContext, ChatMessage } from "@/services/noemAiService";
import { aiCoachingService } from "@/services/aiCoachingService";
import { userGoalsService } from "@/services/userGoalsService";
import { progressService } from "@/services/progressService";
import { supabase } from "@/integrations/supabase/client";
import { 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  Loader2, 
  Database,
  Key,
  MessageSquare,
  Settings,
  TestTube,
  RefreshCw,
  Activity,
  Zap,
  Brain,
  TrendingUp
} from "lucide-react";

interface ValidationCheck {
  name: string;
  status: "pending" | "success" | "error" | "warning";
  message: string;
  details?: string;
}

export default function AIValidationPage() {
  const { user, profile } = useAuth();
  const [checks, setChecks] = useState<ValidationCheck[]>([]);
  const [isValidating, setIsValidating] = useState(false);
  const [testMessage, setTestMessage] = useState("Hello! Can you help me with mindset mastery?");
  const [testResponse, setTestResponse] = useState<string>("");
  const [isTesting, setIsTesting] = useState(false);
  const [userContext, setUserContext] = useState<UserContext | null>(null);
  const [conversationHistory, setConversationHistory] = useState<ChatMessage[]>([]);
  const [apiEndpointTest, setApiEndpointTest] = useState<{
    status: "idle" | "testing" | "success" | "error";
    latency?: number;
    error?: string;
  }>({ status: "idle" });

  const updateCheck = (name: string, status: ValidationCheck["status"], message: string, details?: string) => {
    setChecks(prev => {
      const existing = prev.findIndex(c => c.name === name);
      const newCheck = { name, status, message, details };
      if (existing >= 0) {
        const updated = [...prev];
        updated[existing] = newCheck;
        return updated;
      }
      return [...prev, newCheck];
    });
  };

  const testApiEndpoint = async () => {
    setApiEndpointTest({ status: "testing" });
    const startTime = Date.now();

    try {
      // Test basic connectivity
      const response = await fetch(noemAiService.config.baseUrl + "/health", {
        method: "GET",
        headers: {
          "Authorization": `Bearer ${process.env.NEXT_PUBLIC_NOEM_AI_API_KEY}`
        }
      });

      const latency = Date.now() - startTime;

      if (response.ok) {
        setApiEndpointTest({ 
          status: "success", 
          latency 
        });
        updateCheck("endpoint_test", "success", "API endpoint is reachable", 
          `Latency: ${latency}ms`);
      } else {
        setApiEndpointTest({ 
          status: "error", 
          error: `HTTP ${response.status}: ${response.statusText}` 
        });
        updateCheck("endpoint_test", "error", "API endpoint returned an error", 
          `HTTP ${response.status}: ${response.statusText}`);
      }
    } catch (error) {
      setApiEndpointTest({ 
        status: "error", 
        error: error instanceof Error ? error.message : "Network error" 
      });
      updateCheck("endpoint_test", "error", "Failed to reach API endpoint", 
        error instanceof Error ? error.message : "Network error");
    }
  };

  const runValidation = async () => {
    setIsValidating(true);
    setChecks([]);
    setTestResponse("");

    // Check 1: User Authentication
    updateCheck("authentication", "pending", "Checking user authentication...");
    await new Promise(resolve => setTimeout(resolve, 500));
    
    if (!user) {
      updateCheck("authentication", "error", "No authenticated user found", "Please log in to continue");
      setIsValidating(false);
      return;
    }
    updateCheck("authentication", "success", "User authenticated", `User ID: ${user.id}`);

    // Check 2: Profile Data
    updateCheck("profile", "pending", "Checking profile data...");
    await new Promise(resolve => setTimeout(resolve, 500));
    
    if (!profile) {
      updateCheck("profile", "error", "Profile data not found");
      setIsValidating(false);
      return;
    }
    updateCheck("profile", "success", "Profile loaded", `Name: ${profile.full_name || "Not set"}`);

    // Check 3: Database Tables
    updateCheck("database", "pending", "Checking database tables...");
    await new Promise(resolve => setTimeout(resolve, 500));
    
    try {
      const { data: sessionsCheck, error: sessionsError } = await supabase
        .from("ai_coaching_sessions")
        .select("id")
        .limit(1);

      const { data: historyCheck, error: historyError } = await supabase
        .from("ai_coaching_history")
        .select("id")
        .limit(1);

      if (sessionsError || historyError) {
        updateCheck("database", "error", "Database tables have issues", 
          `Sessions: ${sessionsError?.message || "OK"}, History: ${historyError?.message || "OK"}`);
      } else {
        updateCheck("database", "success", "Database tables accessible", 
          "ai_coaching_sessions and ai_coaching_history are ready");
      }
    } catch (error) {
      updateCheck("database", "error", "Database connection failed", 
        error instanceof Error ? error.message : "Unknown error");
    }

    // Check 4: API Configuration
    updateCheck("api_config", "pending", "Checking API configuration...");
    await new Promise(resolve => setTimeout(resolve, 500));
    
    const apiKey = process.env.NEXT_PUBLIC_NOEM_AI_API_KEY;
    const agentId = process.env.NEXT_PUBLIC_NOEM_AI_AGENT_ID;
    
    if (!apiKey || apiKey === "" || apiKey === "your-noem-ai-api-key-here") {
      updateCheck("api_config", "error", "Noem AI API Key not configured", 
        "Add NEXT_PUBLIC_NOEM_AI_API_KEY to your environment variables");
    } else if (!agentId || agentId === "" || agentId === "your-agent-id-here") {
      updateCheck("api_config", "error", "Noem AI Agent ID not configured", 
        "Add NEXT_PUBLIC_NOEM_AI_AGENT_ID to your environment variables");
    } else {
      updateCheck("api_config", "success", "API credentials configured", 
        `API Key: ${apiKey.substring(0, 8)}..., Agent ID: ${agentId.substring(0, 8)}...`);
    }

    // Check 5: User Context Loading
    updateCheck("user_context", "pending", "Loading user context...");
    await new Promise(resolve => setTimeout(resolve, 500));
    
    try {
      const goals = await userGoalsService.getUserGoals(user.id);
      const progress = await progressService.getUserProgress(user.id);

      const context: UserContext = {
        userId: user.id,
        userName: profile.full_name || "Friend",
        primaryFocus: goals?.primary_focus_pillar_id || undefined,
        goals: goals?.goals || [],
        engagementFrequency: goals?.engagement_frequency || "as-needed",
        coachingTone: goals?.coaching_tone || "balanced",
        currentStreak: progress && progress.length > 0 ? (progress[0].streak_count ?? 0) : 0,
        progressData: progress ? { totalProgress: progress } : undefined
      };

      setUserContext(context);
      updateCheck("user_context", "success", "User context loaded successfully", 
        `Goals: ${context.goals?.length || 0}, Streak: ${context.currentStreak} days`);
    } catch (error) {
      updateCheck("user_context", "warning", "User context partially loaded", 
        error instanceof Error ? error.message : "Some data may be missing");
    }

    // Check 6: Service Configuration
    updateCheck("service_config", "pending", "Checking service configuration...");
    await new Promise(resolve => setTimeout(resolve, 500));
    
    const config = noemAiService.config;
    updateCheck("service_config", "success", "Service configured", 
      `Base URL: ${config.baseUrl}`);

    // Check 7: API Endpoint Connectivity
    updateCheck("endpoint_test", "pending", "Testing API endpoint...");
    await testApiEndpoint();

    setIsValidating(false);
  };

  const testAIMessage = async () => {
    if (!userContext) {
      alert("Please run validation first to load user context");
      return;
    }

    setIsTesting(true);
    setTestResponse("");

    try {
      updateCheck("ai_test", "pending", "Sending test message to AI...");
      
      const response = await noemAiService.sendMessage(
        testMessage,
        userContext,
        conversationHistory
      );

      setTestResponse(response.message);
      
      // Update conversation history
      const newHistory: ChatMessage[] = [
        ...conversationHistory,
        { role: "user", content: testMessage },
        { role: "assistant", content: response.message }
      ];
      setConversationHistory(newHistory);

      if (response.metadata?.error) {
        updateCheck("ai_test", "error", "AI test completed with errors", 
          `Error: ${response.metadata.error}`);
      } else {
        updateCheck("ai_test", "success", "AI response received successfully", 
          `Response length: ${response.message.length} characters`);
        
        // Test database logging
        try {
          await aiCoachingService.logConversation(user!.id, testMessage, response.message);
          updateCheck("db_logging", "success", "Conversation logged to database", 
            "History saved successfully");
        } catch (dbError) {
          updateCheck("db_logging", "warning", "Response received but logging failed", 
            dbError instanceof Error ? dbError.message : "Database error");
        }
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "Unknown error";
      setTestResponse(`Error: ${errorMsg}`);
      updateCheck("ai_test", "error", "AI test failed", errorMsg);
    } finally {
      setIsTesting(false);
    }
  };

  const runComprehensiveTest = async () => {
    if (!userContext) {
      alert("Please run validation first");
      return;
    }

    setIsTesting(true);
    updateCheck("comprehensive_test", "pending", "Running comprehensive test suite...");

    const testScenarios = [
      "What's my current progress?",
      "Help me with stress management",
      "What should I focus on today?"
    ];

    let successCount = 0;
    let totalLatency = 0;

    for (const scenario of testScenarios) {
      try {
        const startTime = Date.now();
        const response = await noemAiService.sendMessage(scenario, userContext, []);
        const latency = Date.now() - startTime;
        
        totalLatency += latency;
        if (response.message && !response.metadata?.error) {
          successCount++;
        }
      } catch (error) {
        console.error("Test scenario failed:", scenario, error);
      }
    }

    const avgLatency = totalLatency / testScenarios.length;
    
    if (successCount === testScenarios.length) {
      updateCheck("comprehensive_test", "success", 
        `All ${testScenarios.length} test scenarios passed`, 
        `Average latency: ${avgLatency.toFixed(0)}ms`);
    } else if (successCount > 0) {
      updateCheck("comprehensive_test", "warning", 
        `${successCount}/${testScenarios.length} test scenarios passed`, 
        `Some scenarios failed`);
    } else {
      updateCheck("comprehensive_test", "error", 
        "All test scenarios failed", 
        "AI integration may not be working correctly");
    }

    setIsTesting(false);
  };

  useEffect(() => {
    if (user && profile) {
      runValidation();
    }
  }, [user, profile]);

  const getStatusIcon = (status: ValidationCheck["status"]) => {
    switch (status) {
      case "success":
        return <CheckCircle2 className="w-5 h-5 text-green-500" />;
      case "error":
        return <XCircle className="w-5 h-5 text-red-500" />;
      case "warning":
        return <AlertCircle className="w-5 h-5 text-yellow-500" />;
      case "pending":
        return <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />;
    }
  };

  const getStatusBadge = (status: ValidationCheck["status"]) => {
    const variants: Record<ValidationCheck["status"], "default" | "secondary" | "destructive" | "outline"> = {
      success: "default",
      error: "destructive",
      warning: "secondary",
      pending: "outline"
    };
    return variants[status];
  };

  return (
    <AppLayout>
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20 p-6">
        <div className="max-w-5xl mx-auto space-y-6">
          {/* Enhanced Header */}
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-brand-primary/10 to-brand-secondary/10 rounded-full border border-brand-primary/20">
              <Brain className="w-4 h-4 text-brand-primary" />
              <span className="text-sm font-medium text-brand-primary">AI Integration Testing</span>
            </div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-brand-primary to-brand-secondary bg-clip-text text-transparent">
              AI Validation Dashboard
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl">
              Comprehensive testing and diagnostics for your Noem AI coaching integration
            </p>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card className="border-2 hover:border-brand-primary/50 transition-all duration-300">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Total Checks</p>
                    <p className="text-2xl font-bold text-foreground">{checks.length}</p>
                  </div>
                  <Activity className="w-8 h-8 text-brand-primary/50" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-2 hover:border-green-500/50 transition-all duration-300">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Passed</p>
                    <p className="text-2xl font-bold text-green-600">
                      {checks.filter(c => c.status === "success").length}
                    </p>
                  </div>
                  <CheckCircle2 className="w-8 h-8 text-green-500/50" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-2 hover:border-red-500/50 transition-all duration-300">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Failed</p>
                    <p className="text-2xl font-bold text-red-600">
                      {checks.filter(c => c.status === "error").length}
                    </p>
                  </div>
                  <XCircle className="w-8 h-8 text-red-500/50" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-2 hover:border-brand-primary/50 transition-all duration-300">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">API Latency</p>
                    <p className="text-2xl font-bold text-foreground">
                      {apiEndpointTest.latency ? `${apiEndpointTest.latency}ms` : "—"}
                    </p>
                  </div>
                  <Zap className="w-8 h-8 text-brand-primary/50" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-3">
            <Button
              onClick={runValidation}
              disabled={isValidating}
              className="bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 transition-opacity"
            >
              {isValidating ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Validating...
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Run Full Validation
                </>
              )}
            </Button>

            <Button
              onClick={runComprehensiveTest}
              disabled={isTesting || !userContext}
              variant="outline"
            >
              {isTesting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Testing...
                </>
              ) : (
                <>
                  <TestTube className="w-4 h-4 mr-2" />
                  Run Comprehensive Test
                </>
              )}
            </Button>
          </div>

          <Tabs defaultValue="checks" className="space-y-6">
            <TabsList className="grid w-full grid-cols-3 lg:w-[400px]">
              <TabsTrigger value="checks">Validation Checks</TabsTrigger>
              <TabsTrigger value="test">Live Test</TabsTrigger>
              <TabsTrigger value="config">Configuration</TabsTrigger>
            </TabsList>

            <TabsContent value="checks" className="space-y-4">
              <Card className="border-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TestTube className="w-5 h-5 text-brand-primary" />
                    Validation Results
                  </CardTitle>
                  <CardDescription>
                    Detailed checks to ensure AI integration is properly configured
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {checks.length === 0 ? (
                    <div className="text-center py-12">
                      <Brain className="w-16 h-16 mx-auto text-muted-foreground/30 mb-4" />
                      <p className="text-muted-foreground">
                        Click "Run Full Validation" to start testing
                      </p>
                    </div>
                  ) : (
                    checks.map((check, index) => (
                      <div
                        key={index}
                        className="flex items-start gap-4 p-4 rounded-xl border-2 bg-card hover:border-brand-primary/30 transition-all duration-300 group"
                      >
                        <div className="flex-shrink-0 mt-1 p-2 rounded-lg bg-muted/50 group-hover:bg-brand-primary/10 transition-colors">
                          {getStatusIcon(check.status)}
                        </div>
                        <div className="flex-1 space-y-2">
                          <div className="flex items-center justify-between">
                            <h3 className="font-semibold text-foreground">{check.message}</h3>
                            <Badge variant={getStatusBadge(check.status)} className="ml-2">
                              {check.status}
                            </Badge>
                          </div>
                          {check.details && (
                            <p className="text-sm text-muted-foreground">{check.details}</p>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="test" className="space-y-4">
              <Card className="border-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MessageSquare className="w-5 h-5 text-brand-primary" />
                    Interactive AI Test
                  </CardTitle>
                  <CardDescription>
                    Send test messages and validate AI responses in real-time
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">Test Message</label>
                    <Textarea
                      value={testMessage}
                      onChange={(e) => setTestMessage(e.target.value)}
                      placeholder="Try: 'Help me with stress management' or 'What should I focus on today?'"
                      className="min-h-[120px] border-2 focus:border-brand-primary"
                    />
                  </div>

                  <div className="flex gap-3">
                    <Button
                      onClick={testAIMessage}
                      disabled={isTesting || !userContext || !testMessage.trim()}
                      className="flex-1 bg-gradient-to-r from-brand-primary to-brand-secondary"
                    >
                      {isTesting ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Sending...
                        </>
                      ) : (
                        <>
                          <MessageSquare className="w-4 h-4 mr-2" />
                          Send Test Message
                        </>
                      )}
                    </Button>

                    <Button
                      onClick={() => {
                        setConversationHistory([]);
                        setTestResponse("");
                      }}
                      variant="outline"
                      disabled={conversationHistory.length === 0}
                    >
                      Clear History
                    </Button>
                  </div>

                  {conversationHistory.length > 0 && (
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-foreground flex items-center gap-2">
                        <TrendingUp className="w-4 h-4" />
                        Conversation History ({conversationHistory.length} messages)
                      </label>
                      <div className="space-y-3 max-h-[400px] overflow-y-auto p-4 rounded-xl bg-muted/30 border-2">
                        {conversationHistory.map((msg, idx) => (
                          <div
                            key={idx}
                            className={`p-3 rounded-lg ${
                              msg.role === "user" 
                                ? "bg-brand-primary/10 border border-brand-primary/20 ml-8" 
                                : "bg-muted border mr-8"
                            }`}
                          >
                            <div className="text-xs font-medium text-muted-foreground mb-1">
                              {msg.role === "user" ? "You" : "AI Coach"}
                            </div>
                            <p className="text-sm text-foreground whitespace-pre-wrap">{msg.content}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {testResponse && conversationHistory.length === 0 && (
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-foreground">AI Response</label>
                      <div className="p-4 rounded-xl bg-gradient-to-br from-muted via-muted to-muted/50 border-2">
                        <p className="text-sm text-foreground whitespace-pre-wrap">{testResponse}</p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="config" className="space-y-4">
              {/* Configuration Guide */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Settings className="w-5 h-5" />
                    Configuration Guide
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3 text-sm">
                    <div className="p-3 rounded-lg bg-muted/50">
                      <h4 className="font-semibold mb-2 flex items-center gap-2">
                        <Key className="w-4 h-4" />
                        Step 1: Get Noem AI Credentials
                      </h4>
                      <p className="text-muted-foreground">
                        Sign up at Noem AI and obtain your API Key and Agent ID from the dashboard.
                      </p>
                    </div>

                    <div className="p-3 rounded-lg bg-muted/50">
                      <h4 className="font-semibold mb-2 flex items-center gap-2">
                        <Settings className="w-4 h-4" />
                        Step 2: Configure Environment Variables
                      </h4>
                      <p className="text-muted-foreground mb-2">
                        Add these to your .env.local file:
                      </p>
                      <code className="block p-2 bg-background rounded text-xs">
                        NEXT_PUBLIC_NOEM_AI_API_KEY=your-api-key-here<br />
                        NEXT_PUBLIC_NOEM_AI_AGENT_ID=your-agent-id-here<br />
                        NEXT_PUBLIC_NOEM_AI_BASE_URL=https://api.noem.ai/v1
                      </code>
                    </div>

                    <div className="p-3 rounded-lg bg-muted/50">
                      <h4 className="font-semibold mb-2 flex items-center gap-2">
                        <Database className="w-4 h-4" />
                        Step 3: Verify Database
                      </h4>
                      <p className="text-muted-foreground">
                        Ensure the following tables exist with proper RLS policies:
                      </p>
                      <ul className="list-disc list-inside mt-2 text-muted-foreground">
                        <li>ai_coaching_sessions</li>
                        <li>ai_coaching_history</li>
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Current Configuration Status */}
              <Card>
                <CardHeader>
                  <CardTitle>Current Configuration</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3 text-sm font-mono">
                    <div className="flex justify-between p-2 bg-muted/50 rounded">
                      <span className="text-muted-foreground">API Key:</span>
                      <span className="text-foreground">
                        {process.env.NEXT_PUBLIC_NOEM_AI_API_KEY 
                          ? `${process.env.NEXT_PUBLIC_NOEM_AI_API_KEY.substring(0, 12)}...` 
                          : "Not set"}
                      </span>
                    </div>
                    <div className="flex justify-between p-2 bg-muted/50 rounded">
                      <span className="text-muted-foreground">Agent ID:</span>
                      <span className="text-foreground">
                        {process.env.NEXT_PUBLIC_NOEM_AI_AGENT_ID 
                          ? `${process.env.NEXT_PUBLIC_NOEM_AI_AGENT_ID.substring(0, 12)}...` 
                          : "Not set"}
                      </span>
                    </div>
                    <div className="flex justify-between p-2 bg-muted/50 rounded">
                      <span className="text-muted-foreground">Base URL:</span>
                      <span className="text-foreground">
                        {process.env.NEXT_PUBLIC_NOEM_AI_BASE_URL || "https://api.noem.ai/v1"}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </AppLayout>
  );
}
