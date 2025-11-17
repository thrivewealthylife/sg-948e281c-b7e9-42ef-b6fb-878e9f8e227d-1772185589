import { useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CheckCircle, XCircle, AlertCircle, Loader2 } from "lucide-react";
import { ProtectedRoute } from "@/components/ProtectedRoute";

export default function NoemDiagnosticsPage() {
  const [testing, setTesting] = useState(false);
  const [results, setResults] = useState<any>(null);
  const [testMessage, setTestMessage] = useState("Hello, this is a test message.");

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
    <ProtectedRoute requireAdmin>
      <AppLayout>
        <div className="container mx-auto p-6 max-w-4xl">
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-foreground mb-2">Noem AI Diagnostics</h1>
            <p className="text-muted-foreground">
              Test and verify your Noem AI configuration
            </p>
          </div>

          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Configuration Check</CardTitle>
              <CardDescription>
                Current Noem AI settings from environment variables
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">API Key Status:</label>
                <div className="flex items-center gap-2">
                  {process.env.NEXT_PUBLIC_NOEM_AI_API_KEY ? (
                    <>
                      <CheckCircle className="w-4 h-4 text-green-500" />
                      <span className="text-sm">Configured (ends with: ...{process.env.NEXT_PUBLIC_NOEM_AI_API_KEY.slice(-6)})</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-4 h-4 text-red-500" />
                      <span className="text-sm">Not configured</span>
                    </>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Agent ID:</label>
                <div className="p-3 bg-muted rounded-md font-mono text-sm break-all">
                  {process.env.NEXT_PUBLIC_NOEM_AI_AGENT_ID || "Not set"}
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
                    <strong>Configuration Error:</strong> Your Agent ID appears to be incorrect. 
                    It should be an alphanumeric string like "agent_abc123xyz", not a human-readable name.
                    <br /><br />
                    <strong>To fix:</strong>
                    <ol className="list-decimal ml-4 mt-2 space-y-1">
                      <li>Go to <a href="https://app.noem.ai" target="_blank" rel="noopener" className="underline">https://app.noem.ai</a></li>
                      <li>Navigate to your agents/bots</li>
                      <li>Find your "TWL AI Coach" agent</li>
                      <li>Copy the actual Agent ID (alphanumeric string)</li>
                      <li>Update NEXT_PUBLIC_NOEM_AI_AGENT_ID in your .env.local file</li>
                      <li>Restart your development server</li>
                    </ol>
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>

          <Card className="mb-6">
            <CardHeader>
              <CardTitle>API Connection Test</CardTitle>
              <CardDescription>
                Send a test message to verify the API is working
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
                    Testing...
                  </>
                ) : (
                  "Run Full Diagnostics"
                )}
              </Button>

              {results && (
                <div className="mt-6 space-y-4">
                  <div className="border-t pt-4">
                    <h3 className="font-semibold mb-3">Test Results:</h3>
                    
                    {results.apiTest && (
                      <div className="space-y-3">
                        <div className="flex items-center gap-2">
                          {results.apiTest.success ? (
                            <CheckCircle className="w-5 h-5 text-green-500" />
                          ) : (
                            <XCircle className="w-5 h-5 text-red-500" />
                          )}
                          <span className="font-medium">
                            {results.apiTest.success ? "API Test Passed" : "API Test Failed"}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-3 text-sm">
                          <div>
                            <span className="text-muted-foreground">Status:</span>
                            <span className="ml-2 font-mono">{results.apiTest.status}</span>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Response Time:</span>
                            <span className="ml-2 font-mono">{results.apiTest.responseTime}</span>
                          </div>
                        </div>

                        {results.apiTest.response && (
                          <div className="space-y-2">
                            <label className="text-sm font-medium">API Response:</label>
                            <pre className="p-3 bg-muted rounded-md text-xs overflow-auto max-h-64">
                              {JSON.stringify(results.apiTest.response, null, 2)}
                            </pre>
                          </div>
                        )}

                        {results.apiTest.error && (
                          <Alert variant="destructive">
                            <AlertCircle className="h-4 w-4" />
                            <AlertDescription>
                              <strong>Error:</strong> {results.apiTest.error}
                            </AlertDescription>
                          </Alert>
                        )}
                      </div>
                    )}
                  </div>

                  {results.errors.length > 0 && (
                    <Alert variant="destructive">
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>
                        <strong>Errors encountered:</strong>
                        <ul className="list-disc ml-4 mt-2">
                          {results.errors.map((error: string, index: number) => (
                            <li key={index}>{error}</li>
                          ))}
                        </ul>
                      </AlertDescription>
                    </Alert>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Quick Fix Guide</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4 text-sm">
                <div>
                  <h4 className="font-semibold mb-2">If you're getting 504 timeout errors:</h4>
                  <ol className="list-decimal ml-4 space-y-2">
                    <li>Verify your Agent ID is correct (alphanumeric, no spaces)</li>
                    <li>Check that your Noem API key is valid</li>
                    <li>Ensure your Noem agent is active in the dashboard</li>
                    <li>Try the API test above to see the exact error</li>
                  </ol>
                </div>

                <div>
                  <h4 className="font-semibold mb-2">Common issues:</h4>
                  <ul className="list-disc ml-4 space-y-1">
                    <li>Agent ID is a name instead of an ID (e.g., "TWL AI Coach" vs "agent_abc123")</li>
                    <li>API key is expired or incorrect</li>
                    <li>Agent is not published/active in Noem dashboard</li>
                    <li>Noem API is experiencing issues (check their status page)</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </AppLayout>
    </ProtectedRoute>
  );
}
