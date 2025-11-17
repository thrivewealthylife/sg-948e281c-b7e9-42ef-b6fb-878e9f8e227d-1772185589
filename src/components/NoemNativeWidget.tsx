import { useEffect, useRef } from "react";
import { useAuth } from "@/contexts/AuthContext";

interface NoemNativeWidgetProps {
  botId?: string;
  elementId?: string;
  options?: {
    inputMessagePlaceHolderText?: string;
    disableCSS?: boolean;
    disableFabButton?: boolean;
    [key: string]: any;
  };
  onMessageSent?: (msg: any) => void;
  onMessageReceived?: (msg: any) => void;
  onEventTriggered?: (event: string, data: any) => void;
}

/**
 * Native Noem ChatBot Widget
 * 
 * Loads and initializes the Noem.AI native JavaScript chatbot widget
 * Automatically passes authenticated user info when available
 */
export function NoemNativeWidget({
  botId = "Njg4ZTZmYmYxOWJmNGViYjlhYTQ1OWM4",
  elementId = "twl-ai",
  options = {
    inputMessagePlaceHolderText: "Type your message here...",
    disableCSS: false,
    disableFabButton: false
  },
  onMessageSent,
  onMessageReceived,
  onEventTriggered
}: NoemNativeWidgetProps) {
  const { user, profile } = useAuth();
  const botInstanceRef = useRef<any>(null);
  const scriptLoadedRef = useRef(false);

  useEffect(() => {
    // Load Noem ChatBot script if not already loaded
    if (!scriptLoadedRef.current && typeof window !== "undefined" && !(window as any).ChatBot) {
      const script = document.createElement("script");
      script.src = "https://app.noem.ai/chatbot-client.min.js";
      script.async = true;
      script.onload = () => {
        scriptLoadedRef.current = true;
        initializeBot();
      };
      script.onerror = (error) => {
        console.error("[NoemNative] Failed to load chatbot script:", error);
      };
      document.body.appendChild(script);

      return () => {
        if (script.parentNode) {
          script.parentNode.removeChild(script);
        }
      };
    } else if (scriptLoadedRef.current) {
      initializeBot();
    }
  }, [user, profile, botId, elementId, options]);

  const initializeBot = () => {
    if (typeof window === "undefined" || !(window as any).ChatBot) {
      console.warn("[NoemNative] ChatBot not available yet");
      return;
    }

    // Clean up existing instance if any
    if (botInstanceRef.current && typeof botInstanceRef.current.destroy === "function") {
      try {
        botInstanceRef.current.destroy();
      } catch (e) {
        console.warn("[NoemNative] Error destroying previous bot instance:", e);
      }
    }

    // Prepare current user object
    const currentUser = user && profile ? {
      userId: user.id,
      displayName: profile.full_name || "User",
      profilePic: profile.avatar_url || null,
      email: user.email || null,
      // Additional context for the AI
      preferences: (profile.metadata as any)?.preferences || {},
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
    } : {
      userId: null,
      displayName: "Guest",
      profilePic: null,
      email: null
    };

    try {
      // Initialize the Noem ChatBot
      const ChatBotConstructor = (window as any).ChatBot;
      const bot = new ChatBotConstructor(botId, currentUser, null, options);

      // Set up event handlers
      if (onMessageSent) {
        bot.onMessageSent = onMessageSent;
      }

      if (onMessageReceived) {
        bot.onMessageReceived = onMessageReceived;
      }

      if (onEventTriggered) {
        bot.onEventTriggered = (event: string, data: any) => {
          console.log("[NoemNative] Event triggered:", event, data);
          onEventTriggered(event, data);
        };
      } else {
        // Default event handler for debugging
        bot.onEventTriggered = (event: string, data: any) => {
          console.log("[NoemNative] Event triggered:", event, data);
        };
      }

      // Initialize the bot
      bot.init();

      botInstanceRef.current = bot;
      console.log("[NoemNative] ChatBot initialized successfully");
    } catch (error) {
      console.error("[NoemNative] Error initializing ChatBot:", error);
    }
  };

  // Render the target element where the bot will attach
  return (
    <div
      id={elementId}
      className="noem-chat-widget-container"
      style={{ position: "relative", zIndex: 9999 }}
    />
  );
}
