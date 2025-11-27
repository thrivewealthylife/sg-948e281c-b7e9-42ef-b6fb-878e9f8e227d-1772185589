import { useState, useEffect, useCallback } from "react";
import { AppLayout } from "@/components/AppLayout";
import { CoachHeader } from "@/components/chat/CoachHeader";
import { MessageList, ChatMessage as UIMessage } from "@/components/chat/MessageList";
import { ChatComposer } from "@/components/chat/ChatComposer";
import { PillarPracticeStrips } from "@/components/chat/PillarPracticeStrips";
import { useAuth } from "@/contexts/AuthContext";
import { openAiService } from "@/services/openAiService";
import type { ChatMessage as ServiceMessage, UserContext } from "@/services/openAiService";
import { useChatPreferences } from "@/hooks/useChatPreferences";
import { useRouter } from "next/router";
import { Loader2 } from "lucide-react";
import { ChatSettingsDrawer } from "@/components/chat/ChatSettingsDrawer";

// Combine and resolve type conflicts
export type AICoachMessage = Omit<UIMessage, 'role'> & {
  role: ServiceMessage['role'];
  timestamp?: string;
};


export default function AICoachPage() {
  const { user, profile } = useAuth();
  const chatPrefs = useChatPreferences();
  const [messages, setMessages] = useState<AICoachMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const router = useRouter();

  const [input, setInput] = useState("");
  const [listening, setListening] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(false);
  const [isDrawerOpen, setDrawerOpen] = useState(false);


  const handleSendMessage = useCallback(async (message: string) => {
    if (!message.trim() || !user || !profile) return;

    const userMessage: AICoachMessage = {
      role: "user",
      content: message,
      timestamp: new Date().toISOString(),
    };

    const newMessages: AICoachMessage[] = [...messages, userMessage];
    setMessages(newMessages);
    setInput("");
    setIsLoading(true);

    try {
      const response = await openAiService.sendMessage(
        message,
        { userId: user.id, userName: profile.full_name || "User" },
        newMessages as ServiceMessage[]
      );

      const assistantMessage: AICoachMessage = {
        role: "assistant",
        content: response.message,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      console.error("Failed to get response from AI", error);
      const errorMessage: AICoachMessage = {
        role: "assistant",
        content: "I'm having trouble connecting right now. Please try again in a moment.",
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  }, [messages, user, profile]);


  useEffect(() => {
    if (user && profile) {
      const userContext: UserContext = {
        userId: user.id,
        userName: profile.full_name || "User",
        primaryFocus: (profile.metadata as any)?.primary_focus || "personal growth",
      };
      
      const systemMessage = openAiService.buildSystemPrompt(userContext);
      
      const welcomeMessage: AICoachMessage = {
        role: "assistant",
        content: `Hi ${userContext.userName}! I'm your Thrive Wealthy Life AI coach. How can I support you today?`,
        timestamp: new Date().toISOString(),
      };
      
      setMessages([
        { role: "system", content: systemMessage, timestamp: new Date().toISOString() },
        welcomeMessage,
      ]);
      setInitialLoading(false);
    }
  }, [user, profile]);

  // Handoff from other parts of the app
  useEffect(() => {
    if (typeof window === "undefined" || messages.length <= 1) return;
    try {
      const handoffRaw = window.sessionStorage.getItem("twl-ai-handoff");
      if (handoffRaw) {
        const handoff = JSON.parse(handoffRaw);
        if (handoff.message) {
          handleSendMessage(handoff.message);
        }
        window.sessionStorage.removeItem("twl-ai-handoff");
      }
    } catch {}
  }, [messages.length, handleSendMessage]);

  const onSend = () => {
    handleSendMessage(input);
  };
  
  if (initialLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-[calc(100vh-200px)]">
          <Loader2 className="w-8 h-8 animate-spin text-brand-primary" />
        </div>
      </AppLayout>
    );
  }

  // Filter out system messages for rendering
  const displayMessages = messages.filter(m => m.role !== 'system') as UIMessage[];

  return (
    <AppLayout>
      <div className="flex flex-col h-[calc(100vh-8rem)]">
        <CoachHeader title="TWL AI Coach" onOpenPillars={() => setDrawerOpen(true)} />
        <PillarPracticeStrips onSelectPrompt={(prompt) => handleSendMessage(prompt)} />
        <MessageList messages={displayMessages} isLoading={isLoading} />
        <ChatComposer
          input={input}
          setInput={setInput}
          onSend={onSend}
          isLoading={isLoading}
          listening={listening}
          toggleListening={() => setListening(l => !l)}
          ttsEnabled={ttsEnabled}
          setTtsEnabled={setTtsEnabled}
        />
        <ChatSettingsDrawer
            isOpen={isDrawerOpen}
            onClose={() => setDrawerOpen(false)}
            preferences={chatPrefs.prefs}
            setModel={chatPrefs.setModel}
            setCustomModelId={chatPrefs.setCustomModelId}
            setSystemPrompt={chatPrefs.setSystemPrompt}
            setTemperature={chatPrefs.setTemperature}
            setMaxTokens={chatPrefs.setMaxTokens}
            setStreamingEnabled={chatPrefs.setStreamingEnabled}
            setHandsFreeListening={chatPrefs.setHandsFreeListening}
            setTapSuggestions={chatPrefs.setTapSuggestions}
            setToolbarEnabled={chatPrefs.setToolbarEnabled}
            onReset={chatPrefs.reset}
          />
      </div>
    </AppLayout>
  );
}