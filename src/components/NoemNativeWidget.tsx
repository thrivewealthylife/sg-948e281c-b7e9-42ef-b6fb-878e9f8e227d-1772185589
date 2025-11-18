import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { QuickReplyTabs } from "@/components/chat/QuickReplyTabs";
import { extractOptions } from "@/lib/chatOptions";
import { ChatToolbar } from "@/components/chat/ChatToolbar";

interface NoemNativeWidgetProps {
  botId?: string;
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

declare global {
  interface Window {
    ChatBot: any;
  }
}

/**
 * Native Noem ChatBot Widget
 * 
 * Loads and initializes the Noem.AI native JavaScript chatbot widget
 * Automatically passes authenticated user info when available
 * 
 * IMPORTANT: Pass the correct Bot ID from your Noem dashboard
 * This should be an alphanumeric ID like "agent_abc123xyz", NOT an API key
 */
export function NoemNativeWidget({
  botId, // Should come from environment variable or props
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
  const initAttemptedRef = useRef(false);

  const [tapSuggestions, setTapSuggestions] = useState<boolean>(true);
  const [toolbarEnabled, setToolbarEnabled] = useState<boolean>(true);
  useEffect(() => {
    try {
      const v = window.localStorage.getItem("twl-ai-tap-suggestions");
      if (v !== null) setTapSuggestions(v !== "false");
    } catch {}
  }, []);
  useEffect(() => {
    try {
      const v = window.localStorage.getItem("twl-ai-toolbar");
      if (v !== null) setToolbarEnabled(v !== "false");
    } catch {}
  }, []);

  useEffect(() => {
    // Only run on client side
    if (typeof window === "undefined") return;

    // Validate bot ID
    if (!botId) {
      console.error("[NoemNative] Bot ID is required. Please provide a valid bot ID from your Noem dashboard.");
      return;
    }

    // Warn if bot ID looks like it might be an API key
    if (botId.length > 50) {
      console.warn("[NoemNative] Bot ID looks suspiciously long. Make sure you're using the Bot ID, not the API Key.");
    }

    // Function to initialize the bot
    const initializeBot = () => {
      // Check if ChatBot is available
      if (!window.ChatBot) {
        console.warn("[NoemNative] ChatBot constructor not available yet");
        return;
      }

      // Prevent multiple initializations
      if (initAttemptedRef.current) {
        console.log("[NoemNative] Bot already initialized, skipping");
        return;
      }

      initAttemptedRef.current = true;

      // Clean up existing instance if any
      if (botInstanceRef.current?.destroy) {
        try {
          botInstanceRef.current.destroy();
        } catch (e) {
          console.warn("[NoemNative] Error destroying previous instance:", e);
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
        console.log("[NoemNative] Initializing ChatBot with ID:", botId);
        
        // Initialize the Noem ChatBot
        const bot = new window.ChatBot(botId, currentUser, null, options);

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
        initAttemptedRef.current = false; // Allow retry on error
      }
    };

    // Load the Noem ChatBot script
    const loadScript = () => {
      // Check if script already exists
      const existingScript = document.querySelector('script[src*="noem.ai"]');
      if (existingScript) {
        console.log("[NoemNative] Script already loaded");
        // If ChatBot is available, initialize immediately
        if (window.ChatBot) {
          initializeBot();
        }
        return;
      }

      console.log("[NoemNative] Loading ChatBot script...");
      
      const script = document.createElement("script");
      script.src = "https://app.noem.ai/chatbot-client.min.js";
      script.async = true;
      
      script.onload = () => {
        console.log("[NoemNative] Script loaded successfully");
        // Wait a bit for the script to fully initialize
        setTimeout(() => {
          initializeBot();
        }, 100);
      };
      
      script.onerror = (error) => {
        console.error("[NoemNative] Failed to load chatbot script:", error);
      };
      
      document.head.appendChild(script);
    };

    // Start the loading process
    loadScript();

    // Cleanup function
    return () => {
      if (botInstanceRef.current?.destroy) {
        try {
          botInstanceRef.current.destroy();
        } catch (e) {
          console.warn("[NoemNative] Error during cleanup:", e);
        }
      }
    };
  }, [botId, user?.id, profile?.full_name]); // Only re-initialize if these change

  // This component doesn't render anything visible
  // The Noem widget attaches itself to the page automatically
  return null;
}
