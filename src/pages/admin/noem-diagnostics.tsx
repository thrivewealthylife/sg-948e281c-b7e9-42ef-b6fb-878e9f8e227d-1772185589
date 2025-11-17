import { useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CheckCircle, XCircle, AlertCircle, Loader2, Copy, ExternalLink, Code } from "lucide-react";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

export default function NoemDiagnosticsPage() {
  const [testing, setTesting] = useState(false);
  const [results, setResults] = useState<any>(null);
  const [testMessage, setTestMessage] = useState("Hello, this is a test message.");
  const [copiedSection, setCopiedSection] = useState<string | null>(null);

  const copyToClipboard = (text: string, section: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSection(section);
    setTimeout(() => setCopiedSection(null), 2000);
  };

  const runDiagnostics = async () => {
    setTesting(true);
    setResults(null);

    const diagnostics: any = {
      timestamp: new Date().toISOString(),
      environment: {},
      apiTest: null,
      errors: []
    };

    // Check environment variables
    try {
      diagnostics.environment = {
        NOEM_API_KEY: process.env.NEXT_PUBLIC_NOEM_AI_API_KEY ? "✓ Set" : "✗ Missing",
        NOEM_AGENT_ID: process.env.NEXT_PUBLIC_NOEM_AI_AGENT_ID || "✗ Missing",
        AGENT_ID_FORMAT: checkAgentIdFormat(process.env.NEXT_PUBLIC_NOEM_AI_AGENT_ID || "")
      };
    } catch (error) {
      diagnostics.errors.push("Failed to check environment variables");
    }

    // Test API connection
    try {
      const startTime = Date.now();
      const response = await fetch("/api/noem/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agent_id: process.env.NEXT_PUBLIC_NOEM_AI_AGENT_ID,
          message: testMessage,
          session_id: "diagnostic-test-" + Date.now(),
          context: { test: true }
        })
      });

      const endTime = Date.now();
      const responseTime = endTime - startTime;

      const data = await response.json();

      diagnostics.apiTest = {
        status: response.status,
        statusText: response.statusText,
        responseTime: responseTime + "ms",
        success: response.ok,
        response: data
      };
    } catch (error) {
      diagnostics.apiTest = {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error"
      };
      diagnostics.errors.push("API test failed: " + (error instanceof Error ? error.message : "Unknown error"));
    }

    setResults(diagnostics);
    setTesting(false);
  };

  const checkAgentIdFormat = (agentId: string): string => {
    if (!agentId) return "✗ Empty";
    if (agentId.includes(" ")) return "✗ Contains spaces (should be alphanumeric)";
    if (agentId.length > 50) return "⚠ Very long (might be API key instead of Agent ID)";
    if (agentId.length < 10) return "⚠ Suspiciously short";
    if (/^[a-zA-Z0-9_-]+$/.test(agentId)) return "✓ Valid format";
    return "⚠ Contains unusual characters";
  };

  return (
    <ProtectedRoute>
      <AppLayout>
        <div className="container mx-auto p-6 max-w-6xl">
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-foreground mb-2">Noem AI Diagnostics & Integration Guide</h1>
            <p className="text-muted-foreground">
              Complete troubleshooting, implementation details, and support guidance
            </p>
          </div>

          {/* Configuration Check Card */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Current Configuration Status</CardTitle>
              <CardDescription>
                Environment variables and Bot ID validation
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">API Key Status:</label>
                <div className="flex items-center gap-2">
                  {process.env.NEXT_PUBLIC_NOEM_AI_API_KEY ? (
                    <>
                      <CheckCircle className="w-4 h-4 text-green-500" />
                      <span className="text-sm">Configured</span>
                      <code className="text-xs bg-muted px-2 py-1 rounded">...{process.env.NEXT_PUBLIC_NOEM_AI_API_KEY.slice(-6)}</code>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-4 h-4 text-red-500" />
                      <span className="text-sm">Not configured</span>
                    </>
                  )}
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <label className="text-sm font-medium">Agent ID:</label>
                <div className="p-3 bg-muted rounded-md font-mono text-sm break-all flex items-center justify-between">
                  <span>{process.env.NEXT_PUBLIC_NOEM_AI_AGENT_ID || "Not set"}</span>
                  {process.env.NEXT_PUBLIC_NOEM_AI_AGENT_ID && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => copyToClipboard(process.env.NEXT_PUBLIC_NOEM_AI_AGENT_ID || "", "agent-id")}
                    >
                      {copiedSection === "agent-id" ? (
                        <CheckCircle className="w-4 h-4 text-green-500" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </Button>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {checkAgentIdFormat(process.env.NEXT_PUBLIC_NOEM_AI_AGENT_ID || "").startsWith("✓") ? (
                    <CheckCircle className="w-4 h-4 text-green-500" />
                  ) : checkAgentIdFormat(process.env.NEXT_PUBLIC_NOEM_AI_AGENT_ID || "").startsWith("⚠") ? (
                    <AlertCircle className="w-4 h-4 text-yellow-500" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-500" />
                  )}
                  <span className="text-sm">{checkAgentIdFormat(process.env.NEXT_PUBLIC_NOEM_AI_AGENT_ID || "")}</span>
                </div>
              </div>

              {(!process.env.NEXT_PUBLIC_NOEM_AI_AGENT_ID || process.env.NEXT_PUBLIC_NOEM_AI_AGENT_ID.includes(" ")) && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    <strong>⚠️ Configuration Error Detected</strong>
                    <p className="mt-2">Your Agent ID appears to be incorrect. It should be an alphanumeric string like <code className="bg-destructive/10 px-1 rounded">agent_abc123xyz</code>, not a human-readable name.</p>
                    <div className="mt-3 space-y-1">
                      <p className="font-semibold">Quick Fix Steps:</p>
                      <ol className="list-decimal ml-4 space-y-1 text-sm">
                        <li>Go to <a href="https://app.noem.ai" target="_blank" rel="noopener" className="underline">app.noem.ai</a></li>
                        <li>Navigate to your "TWL AI Coach" agent</li>
                        <li>Look for "Agent ID" or "Bot ID" field</li>
                        <li>Copy the alphanumeric string (NOT the agent name)</li>
                        <li>Update <code className="bg-destructive/10 px-1 rounded">NEXT_PUBLIC_NOEM_AI_AGENT_ID</code> in .env.local</li>
                        <li>Restart your development server</li>
                      </ol>
                    </div>
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>

          {/* API Connection Test Card */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>API Connection Test</CardTitle>
              <CardDescription>
                Send a test message to verify the API is working correctly
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Test Message:</label>
                <Input
                  value={testMessage}
                  onChange={(e) => setTestMessage(e.target.value)}
                  placeholder="Enter a test message"
                  disabled={testing}
                />
              </div>

              <Button
                onClick={runDiagnostics}
                disabled={testing || !testMessage.trim()}
                className="w-full"
              >
                {testing ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Running Full Diagnostics...
                  </>
                ) : (
                  "Run Full Diagnostics"
                )}
              </Button>

              {results && (
                <div className="mt-6 space-y-4">
                  <Separator />
                  
                  {results.apiTest && (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        {results.apiTest.success ? (
                          <>
                            <CheckCircle className="w-5 h-5 text-green-500" />
                            <span className="font-semibold text-green-600 dark:text-green-400">API Test Passed ✓</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-5 h-5 text-red-500" />
                            <span className="font-semibold text-red-600 dark:text-red-400">API Test Failed ✗</span>
                          </>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-3 text-sm">
                        <div className="flex items-center justify-between p-2 bg-muted rounded">
                          <span className="text-muted-foreground">Status Code:</span>
                          <Badge variant={results.apiTest.status === 200 ? "default" : "destructive"}>
                            {results.apiTest.status}
                          </Badge>
                        </div>
                        <div className="flex items-center justify-between p-2 bg-muted rounded">
                          <span className="text-muted-foreground">Response Time:</span>
                          <span className="font-mono font-semibold">{results.apiTest.responseTime}</span>
                        </div>
                      </div>

                      {results.apiTest.response && (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <label className="text-sm font-medium">API Response:</label>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => copyToClipboard(JSON.stringify(results.apiTest.response, null, 2), "response")}
                            >
                              {copiedSection === "response" ? (
                                <>
                                  <CheckCircle className="w-3 h-3 mr-1" />
                                  Copied
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3 mr-1" />
                                  Copy
                                </>
                              )}
                            </Button>
                          </div>
                          <pre className="p-3 bg-muted rounded-md text-xs overflow-auto max-h-64 border">
                            {JSON.stringify(results.apiTest.response, null, 2)}
                          </pre>
                        </div>
                      )}

                      {results.apiTest.error && (
                        <Alert variant="destructive">
                          <AlertCircle className="h-4 w-4" />
                          <AlertDescription>
                            <strong>Error Details:</strong>
                            <p className="mt-1 font-mono text-xs">{results.apiTest.error}</p>
                          </AlertDescription>
                        </Alert>
                      )}
                    </div>
                  )}

                  {results.errors.length > 0 && (
                    <Alert variant="destructive">
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>
                        <strong>Diagnostic Errors:</strong>
                        <ul className="list-disc ml-4 mt-2 space-y-1">
                          {results.errors.map((error: string, index: number) => (
                            <li key={index} className="text-sm">{error}</li>
                          ))}
                        </ul>
                      </AlertDescription>
                    </Alert>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Implementation Details Card - NEW! */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Code className="w-5 h-5" />
                Implementation Details
              </CardTitle>
              <CardDescription>
                Where to find the Noem integration code in your project
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                  <div className="w-8 h-8 rounded-full bg-brand-primary/10 flex items-center justify-center flex-shrink-0">
                    <span className="text-sm font-bold text-brand-primary">1</span>
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold mb-1">Native Widget Component</h4>
                    <p className="text-sm text-muted-foreground mb-2">
                      The React component that loads the Noem JavaScript SDK
                    </p>
                    <code className="text-xs bg-background px-2 py-1 rounded border">
                      src/components/NoemNativeWidget.tsx
                    </code>
                    <p className="text-xs text-muted-foreground mt-2">
                      Lines 1-193: Component definition, script loading, event handlers
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                  <div className="w-8 h-8 rounded-full bg-brand-primary/10 flex items-center justify-center flex-shrink-0">
                    <span className="text-sm font-bold text-brand-primary">2</span>
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold mb-1">Widget Initialization</h4>
                    <p className="text-sm text-muted-foreground mb-2">
                      Where the widget is rendered in your app
                    </p>
                    <code className="text-xs bg-background px-2 py-1 rounded border">
                      src/components/AppLayout.tsx
                    </code>
                    <p className="text-xs text-muted-foreground mt-2">
                      Line 245-251: &lt;NoemNativeWidget&gt; component with botId prop
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Line 337: "TWL AI" button with id="twl-ai" trigger
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                  <div className="w-8 h-8 rounded-full bg-brand-primary/10 flex items-center justify-center flex-shrink-0">
                    <span className="text-sm font-bold text-brand-primary">3</span>
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold mb-1">Environment Configuration</h4>
                    <p className="text-sm text-muted-foreground mb-2">
                      Where API keys and Agent IDs are stored
                    </p>
                    <code className="text-xs bg-background px-2 py-1 rounded border">
                      .env.local
                    </code>
                    <div className="mt-2 space-y-1 text-xs">
                      <p>Line 27: <code className="bg-background px-1 rounded">NOEM_API_KEY</code> (Backend)</p>
                      <p>Line 28: <code className="bg-background px-1 rounded">NEXT_PUBLIC_NOEM_AI_API_KEY</code> (Frontend)</p>
                      <p className="text-yellow-600 dark:text-yellow-400">Line 34: <code className="bg-background px-1 rounded">NEXT_PUBLIC_NOEM_AI_AGENT_ID</code> ⚠️ THIS IS THE ISSUE</p>
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                  <div className="w-8 h-8 rounded-full bg-brand-primary/10 flex items-center justify-center flex-shrink-0">
                    <span className="text-sm font-bold text-brand-primary">4</span>
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold mb-1">Backend API Routes</h4>
                    <p className="text-sm text-muted-foreground mb-2">
                      API endpoints that communicate with Noem
                    </p>
                    <div className="space-y-1">
                      <code className="text-xs bg-background px-2 py-1 rounded border block">
                        src/pages/api/noem/chat.ts
                      </code>
                      <code className="text-xs bg-background px-2 py-1 rounded border block">
                        src/pages/api/noem/user-context.ts
                      </code>
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                  <div className="w-8 h-8 rounded-full bg-brand-primary/10 flex items-center justify-center flex-shrink-0">
                    <span className="text-sm font-bold text-brand-primary">5</span>
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold mb-1">Service Layer</h4>
                    <p className="text-sm text-muted-foreground mb-2">
                      Business logic for Noem integration
                    </p>
                    <code className="text-xs bg-background px-2 py-1 rounded border">
                      src/services/noemAiService.ts
                    </code>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Questions for Noem Support Card - NEW! */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ExternalLink className="w-5 h-5" />
                Questions for Noem Support
              </CardTitle>
              <CardDescription>
                Copy these questions to ask Noem support for help
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  <strong>Support Contact:</strong> Visit <a href="https://app.noem.ai" target="_blank" rel="noopener" className="underline">app.noem.ai</a> and use their support chat or email support
                </AlertDescription>
              </Alert>

              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold text-sm">Primary Question (Most Important)</h4>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => copyToClipboard(
                        `I'm integrating your native JavaScript widget and need help finding the correct Bot ID / Agent ID. Currently, I have 'TWL AI Coach' in my configuration, but I understand this should be an alphanumeric identifier instead of a human-readable name.

In my Noem dashboard:
1. Where can I find the actual Bot ID or Agent ID for my 'TWL AI Coach' agent?
2. What format should this ID be in? (e.g., agent_abc123xyz, bot_xyz789, UUID, etc.)
3. Is the Bot ID the same as the Agent ID, or are they different?

I'm using:
- Native JavaScript widget (chatbot-client.min.js)
- Bot element triggers configured in the dashboard
- React/Next.js for my frontend

Please provide step-by-step guidance on finding the correct ID.

Thank you!`,
                        "primary-question"
                      )}
                    >
                      {copiedSection === "primary-question" ? (
                        <>
                          <CheckCircle className="w-3 h-3 mr-1" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3 mr-1" />
                          Copy
                        </>
                      )}
                    </Button>
                  </div>
                  <div className="p-3 bg-muted rounded-md text-sm border">
                    <p className="font-medium mb-2">Subject: Help Finding Bot ID for Native Widget Integration</p>
                    <p className="text-muted-foreground">
                      "I'm integrating your native JavaScript widget and need help finding the correct Bot ID / Agent ID. 
                      Currently, I have 'TWL AI Coach' in my configuration, but I understand this should be an alphanumeric 
                      identifier instead of a human-readable name..."
                    </p>
                  </div>
                </div>

                <Separator />

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold text-sm">About Bot Element Triggers</h4>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => copyToClipboard(
                        `I've configured a Bot Element Trigger in my dashboard with:
- Trigger Name: TWL AI
- Element ID: twl-ai
- CSS Selector: Element ID

However, when I click the button with id="twl-ai", the widget doesn't open. What am I missing in the configuration? Does the botId I pass to the ChatBot constructor need to match something specific in my bot element trigger setup?`,
                        "trigger-question"
                      )}
                    >
                      {copiedSection === "trigger-question" ? (
                        <>
                          <CheckCircle className="w-3 h-3 mr-1" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3 mr-1" />
                          Copy
                        </>
                      )}
                    </Button>
                  </div>
                  <div className="p-3 bg-muted rounded-md text-sm border">
                    <p className="text-muted-foreground">
                      "I've configured a Bot Element Trigger in my dashboard with Trigger Name: TWL AI, Element ID: twl-ai, 
                      but when I click the button, the widget doesn't open..."
                    </p>
                  </div>
                </div>

                <Separator />

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold text-sm">About 504 Timeout Errors</h4>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => copyToClipboard(
                        `I'm receiving 504 Gateway Timeout errors when calling your chat API (https://app.noem.ai/api/bot/chat) with my agent ID 'TWL AI Coach'. Is this because the agent ID format is incorrect? Should I be using a different API endpoint or authentication method?`,
                        "timeout-question"
                      )}
                    >
                      {copiedSection === "timeout-question" ? (
                        <>
                          <CheckCircle className="w-3 h-3 mr-1" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3 mr-1" />
                          Copy
                        </>
                      )}
                    </Button>
                  </div>
                  <div className="p-3 bg-muted rounded-md text-sm border">
                    <p className="text-muted-foreground">
                      "I'm receiving 504 Gateway Timeout errors when calling your chat API with my agent ID 'TWL AI Coach'. 
                      Is this because the agent ID format is incorrect?..."
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Quick Fix Guide Card */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Fix Guide</CardTitle>
              <CardDescription>Step-by-step troubleshooting instructions</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div>
                  <h4 className="font-semibold mb-3 flex items-center gap-2">
                    <Badge variant="destructive">Critical</Badge>
                    If you're getting 504 timeout errors:
                  </h4>
                  <ol className="list-decimal ml-6 space-y-2 text-sm">
                    <li>
                      <strong>Find your actual Agent ID:</strong>
                      <ul className="list-disc ml-4 mt-1 space-y-1 text-muted-foreground">
                        <li>Go to <a href="https://app.noem.ai" target="_blank" rel="noopener" className="underline text-foreground">app.noem.ai</a></li>
                        <li>Navigate to your "TWL AI Coach" agent</li>
                        <li>Look for "Agent ID", "Bot ID", or "Widget ID" field</li>
                        <li>Copy the alphanumeric string (NOT the human-readable name)</li>
                      </ul>
                    </li>
                    <li>
                      <strong>Update your .env.local file:</strong>
                      <pre className="mt-2 p-2 bg-muted rounded text-xs border">
NEXT_PUBLIC_NOEM_AI_AGENT_ID=your_actual_agent_id_here
                      </pre>
                    </li>
                    <li>
                      <strong>Restart your development server:</strong>
                      <pre className="mt-2 p-2 bg-muted rounded text-xs border">npm run dev</pre>
                    </li>
                    <li>
                      <strong>Run the diagnostics test above to verify</strong>
                    </li>
                  </ol>
                </div>

                <Separator />

                <div>
                  <h4 className="font-semibold mb-3">Common Issues & Solutions:</h4>
                  <div className="space-y-3">
                    <div className="flex gap-3 p-3 bg-muted/50 rounded">
                      <XCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="font-medium text-sm">Agent ID is a name instead of an ID</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          ❌ Wrong: "TWL AI Coach"<br />
                          ✓ Correct: "agent_abc123xyz" or similar
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-3 p-3 bg-muted/50 rounded">
                      <XCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="font-medium text-sm">Using API key as Bot ID</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          The Bot ID is different from your API key. Check if you're using the API key in the botId field.
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-3 p-3 bg-muted/50 rounded">
                      <XCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="font-medium text-sm">Agent not published/active</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Make sure your agent is published and active in the Noem dashboard.
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-3 p-3 bg-muted/50 rounded">
                      <AlertCircle className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="font-medium text-sm">Noem API service issues</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Check Noem's status page or contact their support if the problem persists after fixing your configuration.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <Separator />

                <div>
                  <h4 className="font-semibold mb-3">Need More Help?</h4>
                  <div className="flex flex-col gap-2">
                    <Button variant="outline" asChild>
                      <a href="https://app.noem.ai" target="_blank" rel="noopener" className="flex items-center gap-2">
                        <ExternalLink className="w-4 h-4" />
                        Open Noem Dashboard
                      </a>
                    </Button>
                    <Button variant="outline" onClick={() => window.location.reload()}>
                      Refresh Page to Reload Configuration
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </AppLayout>
    </ProtectedRoute>
  );
}
