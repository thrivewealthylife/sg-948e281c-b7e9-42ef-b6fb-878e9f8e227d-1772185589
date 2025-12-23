import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Send, Loader2, CheckCircle2, XCircle, RefreshCw, Zap } from "lucide-react";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface ConnectionTest {
  success: boolean;
  message?: string;
  error?: string;
  tests?: {
    apiKey: string;
    gpt5Access: string;
    basicResponse: string;
    streaming: string;
    streamedExample: string;
  };
  details?: {
    solution?: string;
    fallbackModel?: string;
  };
  timestamp?: string;
}

export default function TestMyAgent() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionTest | null>(null);
  const [testingConnection, setTestingConnection] = useState(false);
  const [showChat, setShowChat] = useState(false);

  // Auto-test connection on mount
  useEffect(() => {
    testConnection();
  }, []);

  const testConnection = async () => {
    setTestingConnection(true);
    setConnectionStatus(null);

    try {
      const response = await fetch("/api/coaching/test-connection");
      const data = await response.json();
      setConnectionStatus(data);

      if (data.success) {
        // Auto-show chat if connection successful
        setTimeout(() => setShowChat(true), 1000);
      }
    } catch (error) {
      setConnectionStatus({
        success: false,
        error: error instanceof Error ? error.message : "Failed to connect to test endpoint"
      });
    } finally {
      setTestingConnection(false);
    }
  };

  const sendMessage = async () => {
    if (!input.trim() || loading) return;

    const userMessage: Message = {
      role: "user",
      content: input,
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    try {
      const response = await fetch("/api/my-agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userMessage.content }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to get response");
      }

      const assistantMessage: Message = {
        role: "assistant",
        content: data.response,
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      console.error("Error:", error);
      const errorMessage: Message = {
        role: "assistant",
        content: `Error: ${error instanceof Error ? error.message : "Unknown error"}`,
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 p-4">
      <div className="max-w-4xl mx-auto space-y-4">
        {/* Connection Status Card */}
        <Card className="p-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-gray-900">🔌 OpenAI Connection Test</h2>
                <p className="text-sm text-gray-600">Verifying API access and GPT-5 availability</p>
              </div>
              <Button
                onClick={testConnection}
                disabled={testingConnection}
                variant="outline"
                size="sm"
              >
                {testingConnection ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    Testing...
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Retest
                  </>
                )}
              </Button>
            </div>

            {testingConnection && (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
                <span className="ml-3 text-gray-600">Running connection tests...</span>
              </div>
            )}

            {connectionStatus && !testingConnection && (
              <>
                {connectionStatus.success ? (
                  <Alert className="border-green-500 bg-green-50">
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                    <AlertDescription>
                      <div className="space-y-3">
                        <div className="font-semibold text-green-900">
                          ✅ {connectionStatus.message}
                        </div>
                        
                        {connectionStatus.tests && (
                          <div className="grid grid-cols-2 gap-2 text-sm">
                            <div className="font-medium text-gray-700">API Key:</div>
                            <div className="text-green-600">{connectionStatus.tests.apiKey}</div>
                            
                            <div className="font-medium text-gray-700">GPT-5 Access:</div>
                            <div className="text-green-600">{connectionStatus.tests.gpt5Access}</div>
                            
                            <div className="font-medium text-gray-700">Streaming:</div>
                            <div className="text-green-600">{connectionStatus.tests.streaming}</div>
                          </div>
                        )}

                        {connectionStatus.tests?.basicResponse && (
                          <div className="p-3 bg-white rounded border border-green-200">
                            <div className="text-xs font-medium text-gray-600 mb-1">
                              Test Response:
                            </div>
                            <div className="text-sm text-gray-900">
                              "{connectionStatus.tests.basicResponse}"
                            </div>
                          </div>
                        )}

                        {connectionStatus.timestamp && (
                          <div className="text-xs text-gray-500">
                            Tested: {new Date(connectionStatus.timestamp).toLocaleString()}
                          </div>
                        )}
                      </div>
                    </AlertDescription>
                  </Alert>
                ) : (
                  <Alert variant="destructive">
                    <XCircle className="h-4 w-4" />
                    <AlertDescription>
                      <div className="space-y-3">
                        <div className="font-semibold">❌ Connection Failed</div>
                        <div className="text-sm">{connectionStatus.error}</div>
                        
                        {connectionStatus.details?.solution && (
                          <div className="p-3 bg-red-50 rounded border border-red-200">
                            <div className="text-xs font-medium mb-1">Solution:</div>
                            <div className="text-sm">{connectionStatus.details.solution}</div>
                            {connectionStatus.details.fallbackModel && (
                              <div className="text-sm mt-2">
                                <strong>Fallback:</strong> {connectionStatus.details.fallbackModel}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </AlertDescription>
                  </Alert>
                )}
              </>
            )}
          </div>
        </Card>

        {/* Chat Interface - Only show after successful connection */}
        {showChat && connectionStatus?.success && (
          <Card className="h-[60vh] flex flex-col">
            {/* Header */}
            <div className="p-4 border-b bg-white flex items-center justify-between">
              <div>
                <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <Zap className="w-5 h-5 text-purple-600" />
                  My TWL Agent Test
                </h1>
                <p className="text-sm text-gray-600">Connection verified - Ready to chat!</p>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                <span className="text-xs text-green-600 font-medium">Connected</span>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.length === 0 && (
                <div className="text-center text-gray-500 mt-8">
                  <p className="text-lg font-medium">🤖 Agent is ready!</p>
                  <p className="text-sm mt-2">Try: "Hi", "I'm stressed", "Help me meditate"</p>
                </div>
              )}

              {messages.map((message, index) => (
                <div
                  key={index}
                  className={`flex ${
                    message.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[80%] rounded-lg p-3 ${
                      message.role === "user"
                        ? "bg-purple-600 text-white"
                        : "bg-gray-100 text-gray-900"
                    }`}
                  >
                    <p className="whitespace-pre-wrap text-sm">{message.content}</p>
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex justify-start">
                  <div className="bg-gray-100 rounded-lg p-3">
                    <Loader2 className="w-5 h-5 animate-spin text-gray-600" />
                  </div>
                </div>
              )}
            </div>

            {/* Input */}
            <div className="p-4 border-t bg-white">
              <div className="flex gap-2">
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Type your message..."
                  disabled={loading}
                  className="flex-1"
                />
                <Button onClick={sendMessage} disabled={loading || !input.trim()}>
                  {loading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Send className="w-5 h-5" />
                  )}
                </Button>
              </div>
              <p className="text-xs text-gray-500 mt-2 text-center">
                🎯 Direct agent connection • GPT-5 powered
              </p>
            </div>
          </Card>
        )}

        {!showChat && connectionStatus?.success && (
          <div className="text-center">
            <Button onClick={() => setShowChat(true)} size="lg">
              <Zap className="w-5 h-5 mr-2" />
              Start Testing Agent
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}