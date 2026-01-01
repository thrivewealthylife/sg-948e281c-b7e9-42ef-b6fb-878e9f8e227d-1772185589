import { useEffect, useState } from "react";
import { Loader2, AlertCircle } from "lucide-react";

interface ChatKitWidgetProps {
  userId?: string;
  className?: string;
}

export function ChatKitWidget({ userId, className = "h-[600px] w-full" }: ChatKitWidgetProps) {
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [debugInfo, setDebugInfo] = useState<string[]>([]);
  const [ChatKitComponent, setChatKitComponent] = useState<any>(null);

  useEffect(() => {
    setDebugInfo(prev => [...prev, "ChatKitWidget mounted"]);
    
    // Check if ChatKit script is loaded
    if (typeof window !== "undefined") {
      setDebugInfo(prev => [...prev, "Window object available"]);
      
      // Try to load ChatKit React library
      const loadChatKit = async () => {
        try {
          setDebugInfo(prev => [...prev, "Attempting to import @openai/chatkit-react..."]);
          
          const { ChatKit, useChatKit } = await import("@openai/chatkit-react");
          
          setDebugInfo(prev => [...prev, "✅ ChatKit library imported successfully"]);
          
          // Create the ChatKit component
          function ChatKitWrapper() {
            const { control } = useChatKit({
              api: {
                async getClientSecret(existing) {
                  try {
                    setDebugInfo(prev => [...prev, "Fetching client secret..."]);

                    if (existing) {
                      setDebugInfo(prev => [...prev, "Refreshing existing session"]);
                    }

                    const response = await fetch("/api/chatkit/session", {
                      method: "POST",
                      headers: {
                        "Content-Type": "application/json",
                      },
                      body: JSON.stringify({
                        deviceId: userId || `user_${Date.now()}`,
                      }),
                    });

                    if (!response.ok) {
                      const errorData = await response.json();
                      throw new Error(errorData.error || "Failed to get client secret");
                    }

                    const { client_secret } = await response.json();
                    setDebugInfo(prev => [...prev, "✅ Client secret obtained"]);
                    setIsReady(true);
                    return client_secret;
                  } catch (error: any) {
                    setDebugInfo(prev => [...prev, `❌ Error: ${error.message}`]);
                    setError(error.message);
                    throw error;
                  }
                },
              },
            });

            return <ChatKit control={control} className={className} />;
          }
          
          setChatKitComponent(() => ChatKitWrapper);
          
        } catch (error: any) {
          setDebugInfo(prev => [...prev, `❌ Failed to load ChatKit: ${error.message}`]);
          setError(`Failed to load ChatKit library: ${error.message}`);
        }
      };
      
      loadChatKit();
    }
  }, [userId, className]);

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4 p-8">
        <AlertCircle className="w-12 h-12 text-red-500" />
        <div className="text-center space-y-2">
          <div className="text-red-500 font-semibold">ChatKit Connection Error</div>
          <div className="text-sm text-muted-foreground max-w-md">{error}</div>
        </div>
        
        {/* Debug info */}
        <div className="mt-4 p-4 bg-slate-100 dark:bg-slate-800 rounded-lg max-w-2xl w-full">
          <p className="text-xs font-semibold mb-2">Debug Log:</p>
          <div className="space-y-1 max-h-48 overflow-y-auto">
            {debugInfo.map((info, i) => (
              <p key={i} className="text-xs text-muted-foreground font-mono">
                {i + 1}. {info}
              </p>
            ))}
          </div>
        </div>
        
        <button
          onClick={() => window.location.reload()}
          className="px-4 py-2 bg-brand-primary text-white rounded-lg hover:bg-brand-primary/90 transition-colors"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!ChatKitComponent || !isReady) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <Loader2 className="w-8 h-8 animate-spin text-brand-primary" />
        <p className="text-sm text-muted-foreground">Connecting to AI Coach...</p>
        
        {/* Debug info */}
        <div className="mt-4 p-4 bg-slate-100 dark:bg-slate-800 rounded-lg max-w-md">
          <p className="text-xs font-semibold mb-2">Loading Status:</p>
          <div className="space-y-1">
            {debugInfo.map((info, i) => (
              <p key={i} className="text-xs text-muted-foreground">
                • {info}
              </p>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return <ChatKitComponent />;
}