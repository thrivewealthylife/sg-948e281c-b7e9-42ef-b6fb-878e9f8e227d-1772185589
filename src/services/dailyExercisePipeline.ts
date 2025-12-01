import type { Pipeline, PipelineStep } from "./pipelineFlowService";
import {
  meditationAgent,
  affirmationAgent,
  innerciseAgent,
  journalingInsightAgent,
  wealthAgent,
  loadUserState,
} from "./dailyExerciseAgents";

/**
 * 6 TRANSFORMATION PIPELINES FOR THRIVE WEALTHY LIFE
 * 
 * 1. Daily Alignment Pipeline - Morning routine for clarity and focus
 * 2. Emotional Reset Pipeline - Instant emotional shift (HIGH RETENTION)
 * 3. Mental Clarity Pipeline - Decision-making and removing mental fog
 * 4. Wealth Alignment Pipeline - Money mindset transformation
 * 5. Night Reset Pipeline - Evening closure for better sleep
 * 6. Quantum Alignment Pipeline - Advanced manifestation
 */

// ============================================================================
// 1️⃣ DAILY ALIGNMENT PIPELINE (Morning Routine)
// ============================================================================

export const DailyAlignmentPipeline: Omit<Pipeline, "id" | "created_at" | "updated_at"> = {
  name: "DailyAlignment",
  description: "Start your day with clarity, calm, intention, and inner strength",
  type: "daily_routine",
  estimated_duration_minutes: 15,
  tags: ["morning", "alignment", "focus", "clarity"],
  is_active: true,
  steps: [
    {
      id: "daily_align_meditation",
      order: 1,
      type: "meditation",
      name: "Centering Meditation",
      instructions: "Begin your day by centering your mind and body",
      duration: 3,
      ai_prompt: "Guide a 3-minute morning meditation focused on clarity and calm",
    },
    {
      id: "daily_align_affirmation",
      order: 2,
      type: "affirmation",
      name: "Daily Affirmations",
      instructions: "Declare your intentions with powerful affirmations",
      duration: 2,
      ai_prompt: "Create 3-5 empowering morning affirmations for clarity, focus, and success",
    },
    {
      id: "daily_align_innercise",
      order: 3,
      type: "innercise",
      name: "Mental Strengthening",
      instructions: "Practice a brief innercise to strengthen your mindset",
      duration: 3,
      ai_prompt: "Guide an innercise for mental clarity and focus",
    },
    {
      id: "daily_align_journal",
      order: 4,
      type: "journaling",
      name: "Morning Intention",
      instructions: "Write a brief reflection: What is your main intention for today?",
      ai_prompt: "Prompt user to set one clear intention for the day",
    },
    {
      id: "daily_align_insight",
      order: 5,
      type: "ai_insight",
      name: "AI Insight",
      instructions: "Receive personalized guidance based on your intention",
      ai_prompt: "Provide insight on their daily intention and how to make it real",
    },
    {
      id: "daily_align_action",
      order: 6,
      type: "action_planning",
      name: "One Action Step",
      instructions: "Identify the single most important action to take today",
      ai_prompt: "Help them identify one high-impact action for today",
    },
  ],
};

// ============================================================================
// 2️⃣ EMOTIONAL RESET PIPELINE (Instant Shift) - HIGH RETENTION!
// ============================================================================

export const EmotionalResetPipeline: Omit<Pipeline, "id" | "created_at" | "updated_at"> = {
  name: "EmotionalReset",
  description: "Shift negative emotions instantly with proven techniques",
  type: "quick_reset",
  estimated_duration_minutes: 8,
  tags: ["emotion", "reset", "anxiety", "instant_relief", "high_retention"],
  is_active: true,
  steps: [
    {
      id: "emotion_check",
      order: 1,
      type: "reflection",
      name: "Check Emotion",
      instructions: "What emotion are you feeling right now? Name it.",
      ai_prompt: "Acknowledge their emotion with empathy and validation",
    },
    {
      id: "emotion_breathing",
      order: 2,
      type: "breathing",
      name: "Calming Breath",
      instructions: "Let's use breathing to shift your state",
      duration: 2,
      ai_prompt: "Guide box breathing (4-4-4-4) or 4-7-8 breathing for emotional regulation",
    },
    {
      id: "emotion_innercise",
      order: 3,
      type: "innercise",
      name: "Emotion Release Innercise",
      instructions: "Practice a technique to release this emotion",
      duration: 3,
      ai_prompt: "Guide an emotion-release innercise (tapping, power pause, or pattern interrupt)",
    },
    {
      id: "emotion_reframe",
      order: 4,
      type: "ai_insight",
      name: "Reframe the Moment",
      instructions: "Let's find a more empowering perspective",
      ai_prompt: "Reframe their situation with compassion and wisdom",
    },
    {
      id: "emotion_insight",
      order: 5,
      type: "ai_insight",
      name: "Deeper Insight",
      instructions: "Understanding the message behind the emotion",
      ai_prompt: "Share what this emotion might be teaching them",
    },
    {
      id: "emotion_anchor",
      order: 6,
      type: "closing_anchor",
      name: "Anchoring New State",
      instructions: "Lock in this new, empowered emotional state",
      ai_prompt: "Guide them to anchor their new emotional state with an affirmation or gesture",
    },
  ],
};

// ============================================================================
// 3️⃣ MENTAL CLARITY PIPELINE (Focus + Decision-Making)
// ============================================================================

export const MentalClarityPipeline: Omit<Pipeline, "id" | "created_at" | "updated_at"> = {
  name: "MentalClarity",
  description: "Remove mental fog and take your next clear step",
  type: "transformation",
  estimated_duration_minutes: 10,
  tags: ["clarity", "focus", "decision", "action", "procrastination"],
  is_active: true,
  steps: [
    {
      id: "clarity_scan",
      order: 1,
      type: "reflection",
      name: "Mind Scan",
      instructions: "What's creating confusion or indecision right now?",
      ai_prompt: "Help them articulate what's blocking their clarity",
    },
    {
      id: "clarity_reframe",
      order: 2,
      type: "ai_insight",
      name: "Thought Reframe",
      instructions: "Let's simplify and reframe this situation",
      ai_prompt: "Reframe their confusion into a simple, clear question or choice",
    },
    {
      id: "clarity_innercise",
      order: 3,
      type: "innercise",
      name: "Clarity Innercise",
      instructions: "Practice a mental clarity technique",
      duration: 3,
      ai_prompt: "Guide a clarity-building innercise (mind dump, decision matrix, or future-self consultation)",
    },
    {
      id: "clarity_visualization",
      order: 4,
      type: "visualization",
      name: "Micro-Visualization",
      instructions: "Visualize yourself taking the next step with clarity",
      duration: 2,
      ai_prompt: "Guide a brief visualization of them taking clear, confident action",
    },
    {
      id: "clarity_action",
      order: 5,
      type: "action_planning",
      name: "One Clear Action",
      instructions: "What is the smallest, clearest next step you can take?",
      ai_prompt: "Help them identify the single smallest action that moves them forward",
    },
  ],
};

// ============================================================================
// 4️⃣ WEALTH ALIGNMENT PIPELINE (Money Mindset + Action)
// ============================================================================

export const WealthAlignmentPipeline: Omit<Pipeline, "id" | "created_at" | "updated_at"> = {
  name: "WealthAlignment",
  description: "Align your thoughts, beliefs, and actions with financial abundance",
  type: "transformation",
  estimated_duration_minutes: 12,
  tags: ["wealth", "money", "abundance", "prosperity", "mindset"],
  is_active: true,
  steps: [
    {
      id: "wealth_belief_scan",
      order: 1,
      type: "reflection",
      name: "Belief Scan",
      instructions: "What's your current belief about money or wealth?",
      ai_prompt: "Identify limiting money beliefs and validate their awareness",
    },
    {
      id: "wealth_reframe",
      order: 2,
      type: "ai_insight",
      name: "Belief Reframe",
      instructions: "Transform limiting beliefs into empowering truths",
      ai_prompt: "Reframe their money belief into an abundant, empowering perspective",
    },
    {
      id: "wealth_action",
      order: 3,
      type: "action_planning",
      name: "Daily Money Action",
      instructions: "What's one small wealth-building action you can take today?",
      ai_prompt: "Suggest a practical, achievable money action (save $5, learn one thing, reach out to one contact)",
    },
    {
      id: "wealth_opportunity",
      order: 4,
      type: "ai_insight",
      name: "Opportunity Lens",
      instructions: "See opportunities you might be missing",
      ai_prompt: "Help them see financial opportunities through an abundance lens",
    },
    {
      id: "wealth_anchor",
      order: 5,
      type: "wealth_alignment",
      name: "Wealth Affirmation Anchor",
      instructions: "Anchor your wealth consciousness with a powerful affirmation",
      ai_prompt: "Create a personalized wealth affirmation and anchor it with visualization",
    },
  ],
};

// ============================================================================
// 5️⃣ NIGHT RESET PIPELINE (Evening Closure)
// ============================================================================

export const NightResetPipeline: Omit<Pipeline, "id" | "created_at" | "updated_at"> = {
  name: "NightReset",
  description: "Release the day, quiet your mind, and sleep with peace",
  type: "daily_routine",
  estimated_duration_minutes: 10,
  tags: ["evening", "sleep", "release", "peace", "reset"],
  is_active: true,
  steps: [
    {
      id: "night_breathing",
      order: 1,
      type: "breathing",
      name: "Evening Breath",
      instructions: "Begin winding down with calming breathwork",
      duration: 2,
      ai_prompt: "Guide slow, calming breathing (4-7-8 or extended exhales) for relaxation",
    },
    {
      id: "night_letting_go",
      order: 2,
      type: "innercise",
      name: "Letting Go Innercise",
      instructions: "Release the day's tension and concerns",
      duration: 3,
      ai_prompt: "Guide a letting-go innercise (body scan release, worry release, or forgiveness practice)",
    },
    {
      id: "night_reflection",
      order: 3,
      type: "reflection",
      name: "Evening Reflection",
      instructions: "Reflect briefly: What went well today?",
      ai_prompt: "Prompt gentle reflection on positive moments from the day",
    },
    {
      id: "night_gratitude",
      order: 4,
      type: "gratitude",
      name: "Gratitude Practice",
      instructions: "Name 3 things you're grateful for from today",
      ai_prompt: "Guide gratitude practice focused on today's blessings",
    },
    {
      id: "night_affirmation",
      order: 5,
      type: "affirmation",
      name: "Sleep Affirmation",
      instructions: "Receive a calming affirmation for restful sleep",
      ai_prompt: "Create a peaceful sleep affirmation about rest, renewal, and tomorrow's possibilities",
    },
  ],
};

// ============================================================================
// 6️⃣ QUANTUM ALIGNMENT PIPELINE (Advanced Manifestation)
// ============================================================================

export const QuantumAlignmentPipeline: Omit<Pipeline, "id" | "created_at" | "updated_at"> = {
  name: "QuantumAlignment",
  description: "Align with your highest vibration and quantum field principles",
  type: "transformation",
  estimated_duration_minutes: 15,
  tags: ["quantum", "manifestation", "vibration", "identity", "advanced"],
  is_active: true,
  steps: [
    {
      id: "quantum_state_shift",
      order: 1,
      type: "meditation",
      name: "State Shift Meditation",
      instructions: "Elevate your energetic state to match your desired reality",
      duration: 3,
      ai_prompt: "Guide a high-vibration meditation for quantum alignment",
    },
    {
      id: "quantum_visualization",
      order: 2,
      type: "visualization",
      name: "Quantum Visualization",
      instructions: "Visualize your desired reality as already real",
      duration: 4,
      ai_prompt: "Guide vivid visualization of desired reality in present tense with sensory details",
    },
    {
      id: "quantum_identity",
      order: 3,
      type: "innercise",
      name: "Identity Innercise",
      instructions: "Embody the identity of your future self",
      duration: 3,
      ai_prompt: "Guide identity-shift innercise: 'I am becoming the version of me who...'",
    },
    {
      id: "quantum_emotion",
      order: 4,
      type: "ai_insight",
      name: "Emotion Elevation",
      instructions: "Amplify the emotions of your desired state",
      ai_prompt: "Guide emotional amplification: feel gratitude, joy, and certainty as if it's done",
    },
    {
      id: "quantum_gratitude",
      order: 5,
      type: "gratitude",
      name: "Quantum Gratitude",
      instructions: "Give thanks for what's already manifesting",
      ai_prompt: "Guide gratitude for manifestations as if they've already occurred",
    },
    {
      id: "quantum_anchor",
      order: 6,
      type: "closing_anchor",
      name: "Quantum Anchor",
      instructions: "Lock in this high-vibration state",
      ai_prompt: "Create a quantum anchor phrase or gesture to return to this state anytime",
    },
  ],
};

// ============================================================================
// PIPELINE HANDLERS - Execute each step with AI agents
// ============================================================================

async function handleMeditation(userId: string, context?: any) {
  const userState = await loadUserState(userId);
  const response = await meditationAgent.guide(userState, context?.focus);
  return { message: response.message, data: response.data || {} };
}

async function handleAffirmation(userId: string, context?: any) {
  const userState = await loadUserState(userId);
  const response = await affirmationAgent.create(userState, context?.focus);
  return { message: response.message, data: response.data || {} };
}

async function handleInnercise(userId: string, context?: any) {
  const userState = await loadUserState(userId);
  const response = await innerciseAgent.guide(userState, context?.focus);
  return { message: response.message, data: response.data || {} };
}

async function handleJournaling(userId: string, context?: any) {
  if (!context?.entry) {
    return {
      message: "Please share your reflection or journal entry.",
      data: { awaitingInput: true },
    };
  }
  const userState = await loadUserState(userId);
  const response = await journalingInsightAgent.processJournal(userState, context.entry);
  return { message: response.message, data: response.data || {} };
}

async function handleWealthAlignment(userId: string, context?: any) {
  const userState = await loadUserState(userId);
  const response = await wealthAgent.align(userState, context?.focus);
  return { message: response.message, data: response.data || {} };
}

async function handleReflection(userId: string, context?: any) {
  return {
    message: context?.prompt || "Take a moment to reflect on this question.",
    data: { type: "reflection", awaitingInput: true },
  };
}

async function handleBreathing(userId: string, context?: any) {
  const technique = context?.technique || "4-7-8 breathing";
  return {
    message: `Let's practice ${technique}. Breathe in for 4 counts, hold for 7 counts, exhale for 8 counts. Repeat 3-4 times.`,
    data: { type: "breathing", technique },
  };
}

async function handleVisualization(userId: string, context?: any) {
  const userState = await loadUserState(userId);
  const response = await meditationAgent.guide(userState, "visualization: " + (context?.focus || "your highest self"));
  return { message: response.message, data: { type: "visualization" } };
}

async function handleActionPlanning(userId: string, context?: any) {
  return {
    message: "What is one small, clear action you can take right now or today?",
    data: { type: "action_planning", awaitingInput: true },
  };
}

async function handleClosingAnchor(userId: string, context?: any) {
  return {
    message: "Take a deep breath and anchor this empowered state. You can return to this feeling anytime by taking three conscious breaths.",
    data: { type: "closing_anchor" },
  };
}

async function handleAIInsight(userId: string, context?: any) {
  const userState = await loadUserState(userId);
  const entry = context?.entry || context?.reflection || "seeking guidance";
  const response = await journalingInsightAgent.processJournal(userState, entry);
  return { message: response.message, data: response.data || {} };
}

async function handleGratitude(userId: string, context?: any) {
  return {
    message: "Name 3 things you're grateful for right now. Feel the gratitude as you say each one.",
    data: { type: "gratitude", awaitingInput: true },
  };
}

// ============================================================================
// PIPELINE HANDLER REGISTRIES
// ============================================================================

export const dailyAlignmentHandlers: Record<string, any> = {
  daily_align_meditation: handleMeditation,
  daily_align_affirmation: handleAffirmation,
  daily_align_innercise: handleInnercise,
  daily_align_journal: handleJournaling,
  daily_align_insight: handleAIInsight,
  daily_align_action: handleActionPlanning,
};

export const emotionalResetHandlers: Record<string, any> = {
  emotion_check: handleReflection,
  emotion_breathing: handleBreathing,
  emotion_innercise: handleInnercise,
  emotion_reframe: handleAIInsight,
  emotion_insight: handleAIInsight,
  emotion_anchor: handleClosingAnchor,
};

export const mentalClarityHandlers: Record<string, any> = {
  clarity_scan: handleReflection,
  clarity_reframe: handleAIInsight,
  clarity_innercise: handleInnercise,
  clarity_visualization: handleVisualization,
  clarity_action: handleActionPlanning,
};

export const wealthAlignmentHandlers: Record<string, any> = {
  wealth_belief_scan: handleReflection,
  wealth_reframe: handleAIInsight,
  wealth_action: handleActionPlanning,
  wealth_opportunity: handleAIInsight,
  wealth_anchor: handleWealthAlignment,
};

export const nightResetHandlers: Record<string, any> = {
  night_breathing: handleBreathing,
  night_letting_go: handleInnercise,
  night_reflection: handleReflection,
  night_gratitude: handleGratitude,
  night_affirmation: handleAffirmation,
};

export const quantumAlignmentHandlers: Record<string, any> = {
  quantum_state_shift: handleMeditation,
  quantum_visualization: handleVisualization,
  quantum_identity: handleInnercise,
  quantum_emotion: handleAIInsight,
  quantum_gratitude: handleGratitude,
  quantum_anchor: handleClosingAnchor,
};

// Original DailyExercise pipeline (keep for backward compatibility)
export const DailyExercisePipeline: Omit<Pipeline, "id" | "created_at" | "updated_at"> = {
  name: "DailyExercise",
  description: "Complete daily practice for mind, body, and wealth alignment",
  type: "daily_routine",
  estimated_duration_minutes: 20,
  tags: ["daily", "complete", "transformation"],
  is_active: true,
  steps: [
    {
      id: "trigger",
      order: 1,
      type: "intention_setting",
      name: "Set Your Intention",
      instructions: "What brings you to your practice today?",
    },
    {
      id: "intention_check",
      order: 2,
      type: "ai_chat",
      name: "Intention Check",
      instructions: "Share your intention and let's align your practice",
      ai_prompt: "Acknowledge their intention and suggest how the practice will support it",
    },
    {
      id: "mini_meditation",
      order: 3,
      type: "meditation",
      name: "Mini Meditation",
      instructions: "Center yourself with a brief meditation",
      duration: 3,
      ai_prompt: "Guide a 3-minute centering meditation based on their intention",
    },
    {
      id: "daily_affirmation",
      order: 4,
      type: "affirmation",
      name: "Daily Affirmation",
      instructions: "Receive and embody your personalized affirmations",
      duration: 2,
      ai_prompt: "Create 3-5 powerful affirmations aligned with their intention",
    },
    {
      id: "innercise",
      order: 5,
      type: "innercise",
      name: "Innercise Practice",
      instructions: "Practice a transformative innercise",
      duration: 4,
      ai_prompt: "Guide a relevant innercise technique for their current focus",
    },
    {
      id: "micro_journal",
      order: 6,
      type: "journaling",
      name: "Micro Journal",
      instructions: "Write a brief reflection on your practice",
      ai_prompt: "Prompt them to capture their key insight or breakthrough",
    },
    {
      id: "insight",
      order: 7,
      type: "ai_insight",
      name: "AI Insight",
      instructions: "Receive personalized guidance",
      ai_prompt: "Provide deep insight based on their journal entry and intention",
    },
    {
      id: "wealth_alignment",
      order: 8,
      type: "wealth_alignment",
      name: "Wealth Alignment",
      instructions: "Align with abundance consciousness",
      duration: 2,
      ai_prompt: "Guide wealth alignment practice",
    },
    {
      id: "closing_anchor",
      order: 9,
      type: "closing_anchor",
      name: "Closing Anchor",
      instructions: "Lock in your transformation",
      ai_prompt: "Help them anchor this empowered state",
    },
  ],
};

export const dailyExerciseHandlers: Record<string, any> = {
  trigger: async (userId: string) => ({
    message: "Welcome to your Daily Exercise! What brings you to your practice today?",
    data: { type: "intention_setting" },
  }),
  intention_check: handleAIInsight,
  mini_meditation: handleMeditation,
  daily_affirmation: handleAffirmation,
  innercise: handleInnercise,
  micro_journal: handleJournaling,
  insight: handleAIInsight,
  wealth_alignment: handleWealthAlignment,
  closing_anchor: handleClosingAnchor,
};
