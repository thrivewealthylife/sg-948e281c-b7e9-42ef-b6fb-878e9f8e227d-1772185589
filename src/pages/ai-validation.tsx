
import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import { noemAiService, UserContext, ChatMessage } from "@/services/noemAiService";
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
  RefreshCw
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
        currentStreak: progress && progress.length > 0 ? progress[0].streak_count : 0,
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
      const response = await noemAiService.sendMessage(
        testMessage,
        userContext,
        []
      );

      setTestResponse(response.message);
      
      if (response.metadata?.error) {
        updateCheck("ai_test", "error", "AI test failed", 
          `Error: ${response.metadata.error}`);
      } else {
        updateCheck("ai_test", "success", "AI response received", 
          "Integration is working correctly");
      }
    } catch (error) {
      setTestResponse("Error: " + (error instanceof Error ? error.message : "Unknown error"));
      updateCheck("ai_test", "error", "AI test failed", 
        error instanceof Error ? error.message : "Unknown error");
    } finally {
      setIsTesting(false);
    }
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
      <div className="min-h-screen bg-background p-6">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Header */}
          <div className="space-y-2">
            <h1 className="text-3xl font-bold text-foreground">AI Integration Validation</h1>
            <p className="text-muted-foreground">
              Comprehensive testing and validation of the Noem AI integration
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            <Button
              onClick={runValidation}
              disabled={isValidating}
              className="bg-gradient-to-r from-brand-primary to-brand-secondary"
            >
              {isValidating ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Validating...
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Run Validation
                </>
              )}
            </Button>
          </div>

          {/* Validation Checks */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TestTube className="w-5 h-5" />
                Validation Checks
              </CardTitle>
              <CardDescription>
                System checks to ensure AI integration is properly configured
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {checks.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  Click "Run Validation" to start testing
                </div>
              ) : (
                checks.map((check, index) => (
                  <div
                    key={index}
                    className="flex items-start gap-4 p-4 rounded-lg border bg-card"
                  >
                    <div className="flex-shrink-0 mt-1">
                      {getStatusIcon(check.status)}
                    </div>
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center justify-between">
                        <h3 className="font-semibold text-foreground">{check.message}</h3>
                        <Badge variant={getStatusBadge(check.status)}>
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

          {/* API Test */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5" />
                Live AI Test
              </CardTitle>
              <CardDescription>
                Send a test message to validate the AI response
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Test Message</label>
                <Textarea
                  value={testMessage}
                  onChange={(e) => setTestMessage(e.target.value)}
                  placeholder="Enter your test message..."
                  className="min-h-[100px]"
                />
              </div>

              <Button
                onClick={testAIMessage}
                disabled={isTesting || !userContext}
                className="w-full"
              >
                {isTesting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Testing...
                  </>
                ) : (
                  <>
                    <MessageSquare className="w-4 h-4 mr-2" />
                    Send Test Message
                  </>
                )}
              </Button>

              {testResponse && (
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">AI Response</label>
                  <div className="p-4 rounded-lg bg-muted border">
                    <p className="text-sm text-foreground whitespace-pre-wrap">{testResponse}</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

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
        </div>
      </div>
    </AppLayout>
  );
}
