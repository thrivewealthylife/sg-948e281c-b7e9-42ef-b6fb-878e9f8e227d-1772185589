import { openAiService, UserContext } from "./openAiService";
import { supabase } from "@/integrations/supabase/client";

export interface OnboardingConversation {
  messages: { role: "assistant" | "user"; content: string }[];
  currentStep: string;
  extractedData: {
    pillarId?: string;
    frequency?: string;
    tone?: string;
    intentions?: string;
  };
}

export const onboardingService = {
  async initializeOnboarding(userContext: UserContext): Promise<OnboardingConversation> {
    const initialMessage = await openAiService.sendMessage(
      "You are TWL AI, a personal transformation coach for the Thrive Wealthy Life program. Start an onboarding conversation by warmly welcoming the user and asking what area of their life they'd like to focus on first. The six pillars are: Master Your Mind (mindset), Energy Mastery, Emotional Liberation, Belief Transformation, Vibrational Alignment, and Manifestation Mastery. Keep your response warm, encouraging, and brief (2-3 sentences).",
      userContext,
      []
    );

    return {
      messages: [
        {
          role: "assistant",
          content: initialMessage.message
        }
      ],
      currentStep: "pillar",
      extractedData: {}
    };
  },

  async continueConversation(
    conversation: OnboardingConversation,
    userMessage: string,
    userContext: UserContext
  ): Promise<OnboardingConversation> {
    const updatedMessages = [
      ...conversation.messages,
      { role: "user" as const, content: userMessage }
    ];

    const contextPrompt = this.buildContextPrompt(conversation.currentStep, conversation.extractedData);
    
    const aiResponse = await openAiService.sendMessage(
      `${contextPrompt}\n\nUser's response: ${userMessage}\n\nRespond warmly and guide them to the next step. Keep it brief and conversational.`,
      userContext,
      updatedMessages
    );

    updatedMessages.push({
      role: "assistant",
      content: aiResponse.message
    });

    const extractedData = this.extractDataFromConversation(updatedMessages);
    const nextStep = this.determineNextStep(conversation.currentStep, extractedData);

    return {
      messages: updatedMessages,
      currentStep: nextStep,
      extractedData
    };
  },

  buildContextPrompt(currentStep: string, extractedData: any): string {
    const prompts: Record<string, string> = {
      pillar: "You're helping the user choose their primary focus area from the 6 pillars. Once they mention an area, acknowledge it and ask about their practice frequency (daily, weekly, or flexible).",
      frequency: "The user has chosen their pillar. Now ask how often they'd like to engage with the program: daily practice for rapid transformation, weekly sessions for steady progress, or flexible as-needed practice.",
      tone: "The user has chosen their coaching style. Now ask what coaching style resonates with them: motivational (energizing), spiritual (contemplative), or practical (action-oriented).",
      intentions: "The user has chosen their coaching tone. Now ask them to describe their vision for the next 90 days - what they want to achieve or transform.",
      complete: "Congratulate the user! Their personalized plan is ready. Summarize what they've chosen and express excitement about their journey."
    };

    return prompts[currentStep] || prompts.pillar;
  },

  extractDataFromConversation(messages: { role: string; content: string }[]): any {
    const conversationText = messages.map(m => m.content.toLowerCase()).join(" ");
    const data: any = {};

    const pillarKeywords: Record<string, string[]> = {
      "master-your-mind": ["mind", "mindset", "mental", "thoughts", "thinking"],
      "energy-mastery": ["energy", "vitality", "physical", "body"],
      "emotional-liberation": ["emotion", "emotional", "feelings", "heart"],
      "belief-transformation": ["belief", "beliefs", "transform", "change"],
      "vibrational-alignment": ["vibration", "vibrational", "frequency", "alignment"],
      "manifestation-mastery": ["manifest", "manifestation", "attract", "create"]
    };

    for (const [pillarId, keywords] of Object.entries(pillarKeywords)) {
      if (keywords.some(keyword => conversationText.includes(keyword))) {
        data.pillarId = pillarId;
        break;
      }
    }

    if (conversationText.includes("daily") || conversationText.includes("every day")) {
      data.frequency = "daily";
    } else if (conversationText.includes("weekly") || conversationText.includes("week")) {
      data.frequency = "weekly";
    } else if (conversationText.includes("flexible") || conversationText.includes("as needed")) {
      data.frequency = "flexible";
    }

    if (conversationText.includes("motivational") || conversationText.includes("energiz")) {
      data.tone = "motivational";
    } else if (conversationText.includes("spiritual") || conversationText.includes("contemplate")) {
      data.tone = "spiritual";
    } else if (conversationText.includes("practical") || conversationText.includes("action")) {
      data.tone = "practical";
    }

    const userMessages = messages.filter(m => m.role === "user");
    const lastUserMessage = userMessages[userMessages.length - 1];
    if (lastUserMessage && lastUserMessage.content.length > 50) {
      data.intentions = lastUserMessage.content;
    }

    return data;
  },

  determineNextStep(currentStep: string, extractedData: any): string {
    if (!extractedData.pillarId) return "pillar";
    if (!extractedData.frequency) return "frequency";
    if (!extractedData.tone) return "tone";
    if (!extractedData.intentions) return "intentions";
    return "complete";
  },

  isOnboardingComplete(conversation: OnboardingConversation): boolean {
    const { extractedData } = conversation;
    return !!(
      extractedData.pillarId &&
      extractedData.frequency &&
      extractedData.tone &&
      extractedData.intentions
    );
  }
};