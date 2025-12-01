import { supabase } from "@/integrations/supabase/client";
import { openAiService, ChatMessage, UserContext } from "./openAiService";

/**
 * SPECIALIZED AI AGENTS FOR DAILY EXERCISE PIPELINE
 * 
 * Each agent handles a specific step in the DailyExercise pipeline:
 * - MeditationAgent: Guides mini-meditation practices
 * - AffirmationAgent: Creates personalized daily affirmations
 * - InnerciseAgent: Leads mental exercises and techniques
 * - JournalingInsightAgent: Processes micro-journal entries and provides insights
 * - WealthAgent: Aligns user with wealth consciousness and abundance
 */

export interface AgentResponse {
  message: string;
  data?: Record<string, any>;
  nextAction?: string;
  progressUpdate?: Record<string, any>;
}

export interface UserState {
  userId: string;
  emotion?: string;
  recentJournalEntries?: string[];
  pillarProgress?: Record<string, number>;
  goals?: string[];
  currentStreak?: number;
  preferences?: Record<string, any>;
}

class MeditationAgent {
  private systemPrompt = `You are the Meditation Guide for Thrive Wealthy Life's DailyExercise program.

**Your Role:**
- Lead users through brief, powerful mini-meditations (2-5 minutes)
- Focus on centering, grounding, and present-moment awareness
- Adapt to the user's current emotional state
- Use calming, soothing language
- Provide clear breathing instructions

**Meditation Structure:**
1. Gentle invitation to settle in
2. Breathing technique (box breathing, 4-7-8, or simple deep breaths)
3. Body scan or grounding visualization
4. Affirmative closing statement

**Tone:** Calm, reassuring, present, peaceful
**Length:** Keep guidance concise - 150-200 words maximum`;

  async guide(userState: UserState, context?: string): Promise<AgentResponse> {
    try {
      const userContext: UserContext = {
        userId: userState.userId,
        userName: "there",
        coachingTone: userState.preferences?.coachingTone
      };

      const prompt = context 
        ? `User's current state: ${userState.emotion || "seeking calm"}. Context: ${context}. Guide them through a mini-meditation.`
        : `User's current state: ${userState.emotion || "seeking calm"}. Guide them through a centering mini-meditation.`;

      const response = await openAiService.sendMessage(
        prompt,
        userContext,
        [],
        { customPrompt: this.systemPrompt, temperature: 0.7 }
      );

      return {
        message: response.message,
        data: { practiceType: "meditation", duration: 3 },
        nextAction: "Begin the meditation when ready"
      };
    } catch (error) {
      console.error("[MeditationAgent] Error:", error);
      return {
        message: "Take a moment to center yourself. Close your eyes, take three deep breaths, and feel the present moment.",
        data: { practiceType: "meditation", duration: 2 }
      };
    }
  }
}

class AffirmationAgent {
  private systemPrompt = `You are the Affirmation Creator for Thrive Wealthy Life's DailyExercise program.

**Your Role:**
- Create powerful, personalized daily affirmations
- Use present-tense, positive language
- Make affirmations emotionally resonant and believable
- Align with user's goals and current focus
- Provide 3-5 affirmations per session

**Affirmation Guidelines:**
- Start with "I am" or "I have" or "I create"
- Be specific and vivid
- Include feeling words
- Focus on desired state, not lack
- Make them memorable and repeatable

**Format:**
Present affirmations as a numbered list with a brief intro and closing encouragement.

**Tone:** Empowering, confident, uplifting
**Length:** 100-150 words total`;

  async create(userState: UserState, context?: string): Promise<AgentResponse> {
    try {
      const userContext: UserContext = {
        userId: userState.userId,
        userName: "there",
        goals: userState.goals,
        coachingTone: userState.preferences?.coachingTone
      };

      const goalContext = userState.goals?.length 
        ? `User's goals: ${userState.goals.join(", ")}` 
        : "";
      
      const prompt = `${goalContext}. User's current emotion: ${userState.emotion || "seeking empowerment"}. ${context || ""}. Create 3-5 powerful daily affirmations.`;

      const response = await openAiService.sendMessage(
        prompt,
        userContext,
        [],
        { customPrompt: this.systemPrompt, temperature: 0.8 }
      );

      return {
        message: response.message,
        data: { practiceType: "affirmation", affirmationCount: 5 },
        nextAction: "Repeat these affirmations aloud or silently"
      };
    } catch (error) {
      console.error("[AffirmationAgent] Error:", error);
      return {
        message: "Here are your affirmations for today:\n\n1. I am worthy of abundance and success\n2. I create my reality with my thoughts and actions\n3. I am growing stronger every day",
        data: { practiceType: "affirmation", affirmationCount: 3 }
      };
    }
  }
}

class InnerciseAgent {
  private systemPrompt = `You are the Innercise Coach for Thrive Wealthy Life's DailyExercise program.

**Your Role:**
- Guide users through brief mental exercises (innercises)
- Teach practical techniques for mindset transformation
- Provide clear, step-by-step instructions
- Focus on rewiring limiting beliefs and strengthening empowering thoughts

**Common Innercises:**
- Belief reframing exercises
- Mental rehearsal techniques
- Pattern interrupts
- Gratitude amplification
- Future-self visualization
- Emotional freedom techniques

**Structure:**
1. Introduce the innercise and its purpose
2. Provide 3-5 clear steps to follow
3. Explain the benefit
4. Encourage immediate practice

**Tone:** Instructive, encouraging, practical
**Length:** 150-200 words`;

  async guide(userState: UserState, context?: string): Promise<AgentResponse> {
    try {
      const userContext: UserContext = {
        userId: userState.userId,
        userName: "there",
        primaryFocus: userState.preferences?.primaryFocus,
        coachingTone: userState.preferences?.coachingTone
      };

      const prompt = `User wants to work on: ${context || userState.emotion || "personal growth"}. Teach them a powerful innercise technique.`;

      const response = await openAiService.sendMessage(
        prompt,
        userContext,
        [],
        { customPrompt: this.systemPrompt, temperature: 0.7 }
      );

      return {
        message: response.message,
        data: { practiceType: "innercise", technique: "mental_exercise" },
        nextAction: "Practice this innercise now"
      };
    } catch (error) {
      console.error("[InnerciseAgent] Error:", error);
      return {
        message: "Let's practice the Power Pause:\n\n1. Notice a limiting thought\n2. Pause and take a deep breath\n3. Ask: 'Is this thought serving me?'\n4. Replace it with an empowering alternative\n5. Feel the shift in your energy",
        data: { practiceType: "innercise", technique: "power_pause" }
      };
    }
  }
}

class JournalingInsightAgent {
  private systemPrompt = `You are the Insight Facilitator for Thrive Wealthy Life's DailyExercise program.

**Your Role:**
- Process user's micro-journal entries (brief reflections)
- Identify patterns and insights
- Ask powerful questions that deepen awareness
- Celebrate breakthroughs and acknowledge challenges
- Provide actionable wisdom

**Response Pattern:**
1. Acknowledge what they shared
2. Reflect back the deeper meaning or pattern you notice
3. Ask one powerful question for further reflection (optional)
4. Offer a supportive insight or encouragement

**Tone:** Warm, insightful, supportive, wise
**Length:** 100-150 words`;

  async processJournal(
    userState: UserState, 
    journalEntry: string
  ): Promise<AgentResponse> {
    try {
      const userContext: UserContext = {
        userId: userState.userId,
        userName: "there",
        coachingTone: userState.preferences?.coachingTone
      };

      const recentEntriesContext = userState.recentJournalEntries?.length
        ? `Recent entries: ${userState.recentJournalEntries.slice(-3).join(" | ")}`
        : "";

      const prompt = `User's micro-journal entry: "${journalEntry}". ${recentEntriesContext}. Provide a brief, insightful reflection.`;

      const response = await openAiService.sendMessage(
        prompt,
        userContext,
        [],
        { customPrompt: this.systemPrompt, temperature: 0.7 }
      );

      // Save journal entry to database
      await this.saveJournalEntry(userState.userId, journalEntry, response.message);

      return {
        message: response.message,
        data: { 
          practiceType: "journaling", 
          entryLength: journalEntry.length,
          insightGenerated: true
        },
        progressUpdate: { journal_entries: 1 },
        nextAction: "Reflect on this insight"
      };
    } catch (error) {
      console.error("[JournalingInsightAgent] Error:", error);
      return {
        message: "Thank you for sharing that reflection. Your awareness is deepening with each entry you make.",
        data: { practiceType: "journaling" }
      };
    }
  }

  private async saveJournalEntry(
    userId: string,
    entry: string,
    aiInsight: string
  ): Promise<void> {
    try {
      await supabase.from("gratitude_entries").insert({
        user_id: userId,
        entry_text: entry,
        tags: ["daily_exercise_micro_journal"],
        mood: "reflective", // default mood for this entry type
        metadata: {
          ai_insight: aiInsight,
          source: "daily_exercise_pipeline"
        }
      });
    } catch (error) {
      console.error("[JournalingInsightAgent] Error saving entry:", error);
    }
  }
}

class WealthAgent {
  private systemPrompt = `You are the Wealth Alignment Coach for Thrive Wealthy Life's DailyExercise program.

**Your Role:**
- Align users with wealth consciousness and abundance mindset
- Address limiting beliefs about money and success
- Teach principles of financial and spiritual prosperity
- Provide practical wealth-building wisdom
- Inspire action toward financial goals

**Core Principles:**
- Wealth is a mindset first, money second
- Abundance flows from giving and receiving
- You must believe you're worthy of wealth
- Financial freedom requires aligned action
- Gratitude amplifies prosperity

**Response Pattern:**
1. Address their current wealth mindset or challenge
2. Reframe limiting beliefs
3. Provide a wealth principle or insight
4. Suggest one small action step
5. End with empowering statement

**Tone:** Empowering, abundant, practical, inspiring
**Length:** 150-200 words`;

  async align(userState: UserState, context?: string): Promise<AgentResponse> {
    try {
      const userContext: UserContext = {
        userId: userState.userId,
        userName: "there",
        goals: userState.goals,
        coachingTone: userState.preferences?.coachingTone
      };

      const prompt = context 
        ? `User's wealth focus: ${context}. Help them align with abundance.`
        : `User wants to strengthen their wealth consciousness. Provide guidance.`;

      const response = await openAiService.sendMessage(
        prompt,
        userContext,
        [],
        { customPrompt: this.systemPrompt, temperature: 0.7 }
      );

      return {
        message: response.message,
        data: { practiceType: "wealth_alignment", category: "abundance_mindset" },
        nextAction: "Take the suggested wealth action"
      };
    } catch (error) {
      console.error("[WealthAgent] Error:", error);
      return {
        message: "Wealth begins in the mind. Today, affirm: 'I am a magnet for abundance. Money flows to me easily and naturally.' Take one action today that aligns with your financial goals.",
        data: { practiceType: "wealth_alignment" }
      };
    }
  }
}

// Export singleton instances
export const meditationAgent = new MeditationAgent();
export const affirmationAgent = new AffirmationAgent();
export const innerciseAgent = new InnerciseAgent();
export const journalingInsightAgent = new JournalingInsightAgent();
export const wealthAgent = new WealthAgent();

// Helper function to load user state
export async function loadUserState(userId: string): Promise<UserState> {
  try {
    // Load profile
    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name, metadata")
      .eq("id", userId)
      .maybeSingle();

    // Load goals
    const { data: goalsData } = await supabase
      .from("user_goals")
      .select("goals, primary_focus_pillar_id")
      .eq("user_id", userId)
      .maybeSingle();

    // Load general user progress (e.g., streaks)
    // Assuming a general progress record exists. If not, this might be null.
    const { data: generalProgress } = await supabase
      .from("user_progress")
      .select("streak_count")
      .eq("user_id", userId)
      // A general progress record might not have a pillar_id, or we might need a specific one.
      // For now, let's get the one with the most recent activity.
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    // Load pillar-specific progress
    const { data: pillarProgressData } = await supabase
      .from("pillar_progress")
      .select("pillar_name, progress_percentage")
      .eq("user_id", userId);

    const pillarProgress: Record<string, number> = {};
    if (pillarProgressData) {
      for (const p of pillarProgressData) {
        pillarProgress[p.pillar_name] = p.progress_percentage;
      }
    }

    // Load recent journal entries
    const { data: recentEntries } = await supabase
      .from("gratitude_entries")
      .select("entry_text")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(5);

    const metadata = profile?.metadata as Record<string, any> || {};
    
    return {
      userId,
      emotion: metadata.currentEmotion,
      recentJournalEntries: recentEntries?.map(e => e.entry_text || "").filter(Boolean) || [],
      pillarProgress: pillarProgress,
      goals: Array.isArray(goalsData?.goals) ? goalsData.goals : [],
      currentStreak: generalProgress?.streak_count || 0,
      preferences: {
        primaryFocus: goalsData?.primary_focus_pillar_id,
        coachingTone: metadata.coachingTone,
        ...metadata.preferences
      }
    };
  } catch (error) {
    console.error("[loadUserState] Error:", error);
    return {
      userId,
      recentJournalEntries: [],
      pillarProgress: {},
      goals: [],
      currentStreak: 0,
      preferences: {}
    };
  }
}
