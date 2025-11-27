import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { CoachHeader } from "@/components/chat/CoachHeader";
import { MessageList } from "@/components/chat/MessageList";
import { ChatComposer } from "@/components/chat/ChatComposer";
import { PillarPracticeStrips } from "@/components/chat/PillarPracticeStrips";
import { useAuth } from "@/contexts/AuthContext";
import { openAiService } from "@/services/openAiService";
import type { ChatMessage, UserContext } from "@/services/openAiService";
import { useChatPreferences } from "@/hooks/useChatPreferences";
import { useRouter } from "next/router";
import { Loader2 } from "lucide-react";

export default function AICoachPage() {
  const { user, profile } = useAuth();
  const { preferences, setPreference } = useChatPreferences();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    if (user && profile) {
      const userContext: UserContext = {
        userId: user.id,
        userName: profile.full_name || "User",
        primaryFocus: (profile.metadata as any)?.primary_focus || "personal growth",
      };
      
      const systemMessage = openAiService.buildSystemPrompt(userContext);
      
      const welcomeMessage: ChatMessage = {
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
  }, [messages.length]);

  const handleSendMessage = async (message: string) => {
    if (!message.trim() || !user || !profile) return;

    const userMessage: ChatMessage = {
      role: "user",
      content: message,
      timestamp: new Date().toISOString(),
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setIsLoading(true);

    try {
      const response = await openAiService.sendMessage(
        message,
        { userId: user.id, userName: profile.full_name || "User" },
        newMessages
      );

      const assistantMessage: ChatMessage = {
        role: "assistant",
        content: response.message,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      console.error("Failed to get response from AI", error);
      const errorMessage: ChatMessage = {
        role: "assistant",
        content: "I'm having trouble connecting right now. Please try again in a moment.",
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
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

  return (
    <AppLayout>
      <div className="flex flex-col h-[calc(100vh-8rem)]">
        <CoachHeader coachName="TWL AI Coach" coachModel="GPT-4" />
        <PillarPracticeStrips onSelect={(practice) => router.push(`/pillars/${practice}`)} />
        <MessageList messages={messages} isLoading={isLoading} />
        <ChatComposer
          onSendMessage={handleSendMessage}
          isLoading={isLoading}
          preferences={preferences}
          setPreference={setPreference}
        />
      </div>
    </AppLayout>
  );
}