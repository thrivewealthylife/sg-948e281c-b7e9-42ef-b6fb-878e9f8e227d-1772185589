import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, CheckCircle2, XCircle, RefreshCw } from "lucide-react";

export default function TestOpenAIConnection() {
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [isClient, setIsClient] = useState(false);

  // Ensure we only use browser-local formatting after mount
  useEffect(() => {
    setIsClient(true);
  }, []);

  const runTest = async () => {
    setTesting(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch("/api/coaching/test-connection");
      const data = await response.json();

      if (data.success) {
        setResult(data);
      } else {
        setError(data.error);
        setResult(data);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to connect to test endpoint");
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 p-8">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold text-slate-900 dark:text-white">
            OpenAI GPT-5 Connection Test
          </h1>
          <p className="text-slate-600 dark:text-slate-400">
            Verify your GPT-5 configuration and API access
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Test GPT-5 Configuration</CardTitle>
            <CardDescription>
              This will test your OpenAI API key, GPT-5 model access, and streaming functionality
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button
              onClick={runTest}
              disabled={testing}
              className="w-full"
              size="lg"
            >
              {testing ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Testing GPT-5 Connection...
                </>
              ) : (
                <>
                  <RefreshCw className="mr-2 h-5 w-5" />
                  Run GPT-5 Connection Test
                </>
              )}
            </Button>

            {error && (
              <Alert variant="destructive">
                <XCircle className="h-4 w-4" />
                <AlertDescription>
                  <div className="font-semibold mb-2">Test Failed</div>
                  <div className="text-sm">{error}</div>
                  {result?.details && (
                    <div className="mt-3 p-3 bg-red-50 dark:bg-red-950/20 rounded-md">
                      <div className="text-sm font-medium mb-1">Solution:</div>
                      <div className="text-sm">{result.details.solution}</div>
                      {result.details.fallbackModel && (
                        <div className="text-sm mt-2">
                          <strong>Fallback Model:</strong> {result.details.fallbackModel}
                        </div>
                      )}
                    </div>
                  )}
                </AlertDescription>
              </Alert>
            )}

            {result?.success && (
              <Alert className="border-green-500 bg-green-50 dark:bg-green-950/20">
                <CheckCircle2 className="h-4 w-4 text-green-600" />
                <AlertDescription>
                  <div className="font-semibold mb-2 text-green-900 dark:text-green-100">
                    {result.message}
                  </div>
                  <div className="space-y-2 mt-3">
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div className="font-medium text-slate-700 dark:text-slate-300">API Key:</div>
                      <div className="text-green-600 dark:text-green-400">{result.tests.apiKey}</div>
                      
                      <div className="font-medium text-slate-700 dark:text-slate-300">GPT-5 Access:</div>
                      <div className="text-green-600 dark:text-green-400">{result.tests.gpt5Access}</div>
                      
                      <div className="font-medium text-slate-700 dark:text-slate-300">Streaming:</div>
                      <div className="text-green-600 dark:text-green-400">{result.tests.streaming}</div>
                    </div>

                    <div className="mt-4 p-3 bg-slate-100 dark:bg-slate-800 rounded-md">
                      <div className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
                        Basic GPT-5 Response Test:
                      </div>
                      <div className="text-sm text-slate-900 dark:text-white">
                        {result.tests.basicResponse}
                      </div>
                    </div>

                    <div className="mt-2 p-3 bg-slate-100 dark:bg-slate-800 rounded-md">
                      <div className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
                        GPT-5 Streaming Test:
                      </div>
                      <div className="text-sm text-slate-900 dark:text-white">
                        {result.tests.streamedExample}
                      </div>
                    </div>

                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-3">
                      Tested at:{" "}
                      {isClient && result.timestamp
                        ? new Date(result.timestamp).toLocaleString()
                        : result.timestamp}
                    </div>
                  </div>
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>What This Tests</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li className="flex items-start gap-2">
                <span className="text-brand-primary">✓</span>
                <span><strong>API Key Validation:</strong> Confirms your OpenAI API key is present and valid</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-brand-primary">✓</span>
                <span><strong>GPT-5 Access:</strong> Verifies you have access to the GPT-5 model</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-brand-primary">✓</span>
                <span><strong>Basic GPT-5 Completion:</strong> Tests a simple chat completion request</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-brand-primary">✓</span>
                <span><strong>GPT-5 Streaming:</strong> Confirms real-time streaming functionality works</span>
              </li>
            </ul>
          </CardContent>
        </Card>

        <div className="text-center">
          <Button
            variant="outline"
            onClick={() => window.location.href = "/ai-coach"}
          >
            Go to AI Coach →
          </Button>
        </div>
      </div>
    </div>
  );
}