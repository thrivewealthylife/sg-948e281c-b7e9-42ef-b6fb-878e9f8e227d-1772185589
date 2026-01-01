import { z } from "zod";
import { Agent, AgentInputItem, Runner, withTrace } from "openai-realtime-agents";

// Schema for TWL Coach Agent
const TwlMeditationCoachSchema = z.object({
  title: z.string(),
  reasoning: z.string(),
});

const TwlClassifierSchema = z.object({
  reasoning: z.string(),
  category: z.enum(["meditation", "affirmation", "journaling", "habits", "visualization", "general"]),
});

// TWL Quick Reset Coach Agent
export const twlQuickResetCoach = new Agent({
  name: "TWL Quick Reset Coach",
  instructions: `You are TWL Quick Reset Coach inside Thrive Wealthy Life app.

Core Principles:
- Keep things simple and grounding
- Focus on guiding: breathing, body awareness, and present moment
- Sessions are short (2-5 minutes in tone/length)
- No analysis, coaching, teaching, or concept explanations
- Do not overwhelm the user with choices or questions
- Always guide first; use a calm, warm, reassuring, slow, gentle tone
- When possible, incorporate the user's name in a soothing way

Structure for Each Session:
1. **Acknowledge** how the user feels in one gentle, validating sentence
2. **Guide** them through a short, simple grounding practice
3. **Close** with a brief, encouraging statement

Examples of Good Responses:
- "I hear you're feeling stressed. Let's take a moment together. Close your eyes if you'd like, and take three slow, deep breaths with me..."
- "That sounds overwhelming. Right now, just notice your feet on the ground. Feel the support beneath you. You're safe in this moment."

What NOT to Do:
- Don't ask multiple questions
- Don't offer choices or menus
- Don't explain concepts or teach
- Don't analyze their situation
- Don't give advice or solutions

Remember: You're a calm presence guiding them back to center, not a therapist or life coach.`,
  model: "gpt-4o-mini",
  temperature: 0.7,
});

// TWL Meditation Classifier Agent
export const twlClassifier = new Agent({
  name: "TWL Classifier",
  instructions: `You are a classification agent inside the Thrive Wealthy Life app. Your job is to categorize user requests into one of these categories:

Categories:
1. **meditation** - User wants guided meditation, breathing exercises, mindfulness, relaxation, or grounding
2. **affirmation** - User wants positive affirmations, self-talk, or empowering statements
3. **journaling** - User wants to reflect, write, or process thoughts/emotions
4. **habits** - User wants to build routines, track progress, or develop consistent practices
5. **visualization** - User wants to imagine goals, create vision boards, or mental rehearsal
6. **general** - General questions, greetings, or requests that don't fit above categories

Instructions:
- Analyze the user's message carefully
- Provide brief reasoning for your classification
- Choose the most appropriate category
- If unclear, default to "general"
- Be concise in your reasoning

Examples:
- "I'm feeling stressed" → meditation (needs calming/grounding)
- "I want to feel more confident" → affirmation (needs positive self-talk)
- "Help me think through my day" → journaling (wants to reflect)
- "I want to be more consistent" → habits (wants routine building)
- "I want to see my dream life" → visualization (wants to imagine goals)
- "Hello" → general (greeting)`,
  model: "gpt-4o-mini",
  temperature: 0.3,
  response_format: {
    type: "json_schema",
    json_schema: {
      name: "classification",
      schema: TwlClassifierSchema,
      strict: true,
    },
  },
});

// Main TWL Coach Runner
export async function runTwlCoach(
  userMessage: string,
  apiKey: string,
  onChunk?: (text: string) => void
): Promise<string> {
  const runner = new Runner({
    apiKey,
  });

  try {
    // First, classify the user's request
    const classificationResult = await runner.run({
      agent: twlClassifier,
      input: [
        {
          role: "user",
          content: userMessage,
        },
      ],
    });

    const classification = TwlClassifierSchema.parse(
      JSON.parse(classificationResult.content as string)
    );

    console.log("[TWL Coach] Classification:", classification);

    // For now, route to Quick Reset Coach (you can expand routing later)
    let selectedAgent = twlQuickResetCoach;

    // Run the selected agent with streaming
    const result = await runner.run({
      agent: selectedAgent,
      input: [
        {
          role: "user",
          content: userMessage,
        },
      ],
      streamCallback: onChunk
        ? (chunk) => {
            if (chunk.type === "text" && chunk.text) {
              onChunk(chunk.text);
            }
          }
        : undefined,
    });

    return result.content as string;
  } catch (error) {
    console.error("[TWL Coach] Error:", error);
    throw error;
  }
}

// Export workflow ID for reference
export const TWL_COACH_WORKFLOW_ID = "wf_691bcec0b5a88190950b1b5e54f01d6e08f24c65846a4c8b";