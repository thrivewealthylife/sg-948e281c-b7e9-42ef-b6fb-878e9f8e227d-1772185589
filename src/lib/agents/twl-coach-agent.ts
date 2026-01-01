import OpenAI from "openai";
import { z } from "zod";

// --- Agent SDK Shim (Compatible Implementation) ---
// This allows us to use the Agent SDK structure with the standard OpenAI library

export class Agent {
  name: string;
  instructions: string;
  model: string;
  temperature: number;

  constructor(config: { name: string; instructions: string; model: string; temperature: number }) {
    this.name = config.name;
    this.instructions = config.instructions;
    this.model = config.model;
    this.temperature = config.temperature;
  }
}

// --- Your Agent Definitions ---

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

// --- Runner Implementation ---

export async function runTwlCoach(
  userMessage: string,
  apiKey: string,
  onChunk?: (text: string) => void
): Promise<string> {
  const openai = new OpenAI({ apiKey });
  const agent = twlQuickResetCoach;

  try {
    console.log(`[Agents SDK] Running agent: ${agent.name}`);

    const stream = await openai.chat.completions.create({
      model: agent.model,
      messages: [
        { role: "system", content: agent.instructions },
        { role: "user", content: userMessage }
      ],
      temperature: agent.temperature,
      stream: true,
    });

    let fullResponse = "";

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || "";
      if (content) {
        fullResponse += content;
        if (onChunk) {
          onChunk(content);
        }
      }
    }

    return fullResponse;
  } catch (error) {
    console.error("[Agents SDK] Error:", error);
    throw error;
  }
}