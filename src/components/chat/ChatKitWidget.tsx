import { ChatKit, useChatKit } from "@openai/chatkit-react";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

interface ChatKitWidgetProps {
  userId?: string;
  className?: string;
}

export function ChatKitWidget({ userId, className = "h-[600px] w-full" }: ChatKitWidgetProps) {
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { control } = useChatKit({
    api: {
      async getClientSecret(existing) {
        try {
          console.log("[ChatKit] Fetching client secret...");

          if (existing) {
            console.log("[ChatKit] Refreshing existing session");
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
          console.log("[ChatKit] Client secret obtained");
          setIsReady(true);
          return client_secret;
        } catch (error: any) {
          console.error("[ChatKit] Error getting client secret:", error);
          setError(error.message);
          throw error;
        }
      },
    },
  });

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4 p-8 text-center">
        <div className="text-red-500 font-semibold">ChatKit Connection Error</div>
        <div className="text-sm text-muted-foreground">{error}</div>
        <button
          onClick={() => window.location.reload()}
          className="px-4 py-2 bg-brand-primary text-white rounded-lg hover:bg-brand-primary/90 transition-colors"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!isReady) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <Loader2 className="w-8 h-8 animate-spin text-brand-primary" />
        <p className="text-sm text-muted-foreground">Connecting to AI Coach...</p>
      </div>
    );
  }

  return <ChatKit control={control} className={className} />;
}