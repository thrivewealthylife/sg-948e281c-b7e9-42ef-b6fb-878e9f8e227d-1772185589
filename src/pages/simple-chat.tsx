import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Send, Loader2, Brain } from "lucide-react";
import { agentChatService, type AgentWorkflowEvent } from "@/services/agentChatService";

interface Message {
  role: "user" | "assistant";
  content: string;
}

export default function SimpleChat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [streamingResponse, setStreamingResponse] = useState("");
  const [workflowEvents, setWorkflowEvents] = useState<AgentWorkflowEvent[]>([]);
  const [showWorkflow, setShowWorkflow] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streamingResponse, workflowEvents]);

  const sendMessage = async () => {
    if (!input.trim() || loading) return;

    const userMessage: Message = {
      role: "user",
      content: input,
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);
    setStreamingResponse("");
    setWorkflowEvents([]);
    setShowWorkflow(true);

    try {
      // Use the agent chat service with streaming
      await agentChatService.sendMessageStream(
        userMessage.content,
        "simple-chat-user", // Simple user ID for embedded chat
        // Chunk callback - builds up the streaming response
        (chunk: string) => {
          setStreamingResponse((prev) => prev + chunk);
        },
        // Workflow event callback - shows agent reasoning
        (event: AgentWorkflowEvent) => {
          setWorkflowEvents((prev) => [...prev, event]);
          
          // Keep workflow visible during processing
          if (event.type === "status") {
            // handle status events, including any 'final' text inside content if needed
            // e.g. you might check: if (event.content.includes("final")) { ... }
          }
        }
      );

      // Add final message to history
      const finalMessage: Message = {
        role: "assistant",
        content: streamingResponse,
      };
      setMessages((prev) => [...prev, finalMessage]);
      setStreamingResponse("");

    } catch (error) {
      console.error("Error:", error);
      const errorMessage: Message = {
        role: "assistant",
        content: `Sorry, I encountered an error. Please try again.`,
      };
      setMessages((prev) => [...prev, errorMessage]);
      setShowWorkflow(false);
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
      <div className="max-w-4xl mx-auto">
        <Card className="h-[80vh] flex flex-col">
          {/* Header */}
          <div className="p-6 border-b bg-white">
            <h1 className="text-2xl font-bold text-gray-900">TWL AI Coach</h1>
            <p className="text-sm text-gray-600">Simple embedded chat interface</p>
          </div>

          {/* Agent Workflow Display */}
          {showWorkflow && workflowEvents.length > 0 && (
            <div className="p-4 bg-slate-50 border-b">
              <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2">
                <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
                  <Brain className="h-4 w-4 animate-pulse" />
                  Agent Workflow
                </div>
                <div className="space-y-1 text-xs text-slate-600">
                  {workflowEvents.map((event, idx) => (
                    <div key={idx} className="flex items-start gap-2">
                      {event.type === "reasoning" && <span className="text-purple-500">🧠</span>}
                      {event.type === "tool" && <span className="text-blue-500">🔧</span>}
                      {event.type === "status" && <span className="text-green-500">✓</span>}
                      {event.type === "error" && <span className="text-red-500">✗</span>}
                      <span className="flex-1">
                        {event.step && <span className="text-slate-400">Step {event.step}: </span>}
                        {event.content}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {messages.length === 0 && !streamingResponse && (
              <div className="text-center text-gray-500 mt-8">
                <p className="text-lg">Start a conversation with your AI Coach</p>
                <p className="text-sm mt-2">Ask anything - I'll show you my thinking process!</p>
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
                  className={`max-w-[80%] rounded-lg p-4 ${
                    message.role === "user"
                      ? "bg-blue-600 text-white"
                      : "bg-gray-100 text-gray-900"
                  }`}
                >
                  <p className="whitespace-pre-wrap">{message.content}</p>
                </div>
              </div>
            ))}

            {/* Streaming Response */}
            {streamingResponse && (
              <div className="flex justify-start">
                <div className="max-w-[80%] bg-gray-100 text-gray-900 rounded-lg p-4">
                  <p className="whitespace-pre-wrap">{streamingResponse}</p>
                  <span className="inline-block w-2 h-4 bg-gray-400 animate-pulse ml-1"></span>
                </div>
              </div>
            )}

            {loading && !streamingResponse && (
              <div className="flex justify-start">
                <div className="bg-gray-100 rounded-lg p-4">
                  <Loader2 className="w-5 h-5 animate-spin text-gray-600" />
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-6 border-t bg-white">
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
              Powered by TWL AI Coach with OpenAI Agents
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}