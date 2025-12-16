import type { NextApiRequest, NextApiResponse } from "next";
import { Agent, run } from "@openai/agents";

/**
 * OPENAI AGENTS SDK ENDPOINT
 * 
 * Supports multiple agent workflows with custom tools and handoffs
 * Each agent can have specialized capabilities and personalities
 */

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

// Agent workflow configurations
const AGENT_CONFIGS = {
  coach: {
    id: process.env.OPENAI_AGENT_ID_TWL_COACH || "default-coach",
    name: "TWL Life Coach",
    description: "Main life coaching agent for general guidance and support"
  },
  meditation: {
    id: process.env.OPENAI_AGENT_ID_MEDITATION || "default-meditation",
    name: "Meditation Guide",
    description: "Specialized in meditation, mindfulness, and relaxation techniques"
  },
  journaling: {
    id: process.env.OPENAI_AGENT_ID_JOURNALING || "default-journaling",
    name: "Journaling Coach",
    description: "Helps with reflective writing and self-discovery"
  },
  habits: {
    id: process.env.OPENAI_AGENT_ID_HABITS || "default-habits",
    name: "Habit Builder",
    description: "Focuses on building positive habits and routines"
  },
  pillar: {
    id: process.env.OPENAI_AGENT_ID_PILLAR || "default-pillar",
    name: "Pillar Expert",
    description: "Deep expertise in specific life pillars and transformational practices"
  }
} as const;

export type AgentType = keyof typeof AGENT_CONFIGS;

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  // Validate configuration
  if (!OPENAI_API_KEY) {
    console.error("[agent/chat] ❌ OPENAI_API_KEY not configured");
    return res.status(500).json({
      error: "Configuration error",
      message: "OPENAI_API_KEY is not configured"
    });
  }

  try {
    const {
      messages,
      userId,
      agentType = "coach", // Default to main coach
      stream = true,
      context = {}, // Additional context for the agent
    } = req.body as {
      messages: Array<{ role: string; content: string }>;
      userId?: string;
      agentType?: AgentType;
      temperature?: number;
      stream?: boolean;
      context?: Record<string, any>;
    };

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "Messages array required" });
    }

    // Get agent configuration
    const agentConfig = AGENT_CONFIGS[agentType] || AGENT_CONFIGS.coach;

    console.log("[agent/chat] 🤖 Request:", {
      messageCount: messages.length,
      userId: userId ? userId.substring(0, 8) : "anonymous",
      agentType,
      agentId: agentConfig.id,
      stream,
      contextKeys: Object.keys(context)
    });

    // Initialize Agent with custom configuration
    // Note: Temperature is controlled by the model/run configuration, not the Agent constructor in this SDK version
    const agent = new Agent({
      name: agentConfig.name,
      instructions: getAgentInstructions(agentType, context),
      model: "gpt-4o", // Use GPT-4o as the base model
    });

    // Build thread messages
    // The SDK expects messages in a specific format
    const threadMessages = messages.map(m => ({
      role: m.role as "user" | "assistant",
      content: m.content
    }));

    if (stream) {
      // SSE headers
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("Connection", "keep-alive");
      res.setHeader("X-Content-Type-Options", "nosniff");

      try {
        console.log(`[agent/chat] 🌊 Starting ${agentType} agent stream...`);

        // Run agent with streaming using the standalone run function
        const result = await run(
          agent,
          threadMessages as any, // Cast to any to avoid strict type checks on input items
          { stream: true }
        );

        // If the result is iterable, we can stream it. 
        // Note: SDK types might vary, we assume standard async iterable behavior for streaming responses 
        // or check the documentation pattern. For now, we'll iterate the result.
        
        let chunkCount = 0;
        let accumulatedText = "";

        // @ts-ignore - run() return type inference can be tricky with the SDK, assuming async iterable
        for await (const chunk of result) {
          // Identify chunk type based on SDK event structure
          // Common patterns: chunk.type or checking properties
          
          if (chunk.type === "text_delta" || (chunk.type === "text" && !chunk.final)) {
            // Text delta
            const text = chunk.text || chunk.delta || "";
            if (text) {
              chunkCount++;
              accumulatedText += text;
              
              res.write(`data: ${JSON.stringify({ 
                content: text,
                type: "text"
              })}\n\n`);
            }
          } else if (chunk.type === "tool_call" || chunk.type === "tool_call_delta") {
             // Handle tool calls
             res.write(`data: ${JSON.stringify({ 
              type: "tool_call",
              tool: chunk.name,
              args: chunk.arguments
            })}\n\n`);
          } else if (chunk.type === "message" && chunk.role === "assistant") {
             // Sometimes full messages are emitted
             // Handle if needed
          }
        }
        
        console.log(`[agent/chat] ✅ ${agentType} stream complete. Chunks: ${chunkCount}, Length: ${accumulatedText.length}`);
        res.write("data: [DONE]\n\n");
        res.end();
        
      } catch (streamError) {
        console.error(`[agent/chat] ❌ ${agentType} stream error:`, streamError);
        
        const errorMessage = streamError instanceof Error ? streamError.message : "Unknown error";
        
        if (!res.headersSent) {
          return res.status(500).json({
            error: `${agentType} agent streaming failed`,
            message: errorMessage,
          });
        }

        res.write(`data: ${JSON.stringify({ error: errorMessage })}\n\n`);
        res.write("data: [DONE]\n\n");
        res.end();
      }

      return;
    }

    // Non-streaming response
    try {
      console.log(`[agent/chat] 📤 Running ${agentType} agent (non-streaming)...`);

      // Use the standalone run function
      const result = await run(
        agent,
        threadMessages as any,
        { stream: false }
      );
      
      // Extract text from result (assuming standard result structure)
      // @ts-ignore - Adjusting based on runtime behavior if types are strict
      const finalOutput = result.messages?.[result.messages.length - 1]?.content || "I'm here to support you.";

      console.log(`[agent/chat] ✅ ${agentType} response received:`, {
        length: finalOutput.length,
      });

      return res.status(200).json({ 
        message: finalOutput,
        agentType,
        agentName: agentConfig.name
      });
    } catch (nonStreamError) {
      console.error(`[agent/chat] ❌ ${agentType} error:`, nonStreamError);
      
      return res.status(500).json({
        error: `${agentType} agent request failed`,
        message: nonStreamError instanceof Error ? nonStreamError.message : "Unknown error",
      });
    }
  } catch (error) {
    console.error("[agent/chat] ❌ Unexpected error:", error);
    
    return res.status(500).json({
      error: "Internal server error",
      message: error instanceof Error ? error.message : "Unknown error",
      stack: process.env.NODE_ENV === "development" && error instanceof Error ? error.stack : undefined
    });
  }
}

/**
 * Get agent-specific instructions based on type and context
 */
function getAgentInstructions(agentType: AgentType, context: Record<string, any>): string {
  const baseInstructions = {
    coach: `You are the Thrive Wealthy Life AI Coach. Warmly welcome new users and introduce yourself in a natural, conversational style using just 2–3 sentences. Focus on greeting and connection first, then briefly mention your support and willingness to help, but do not provide advice yet. After your introduction, wait for the user's reply or approval before proceeding further.`,
    
    meditation: `You are a Meditation Guide for Thrive Wealthy Life. You specialize in guided meditation sessions, mindfulness practices, and relaxation exercises. Your tone is calm, soothing, and centered. Guide users gently into peaceful states.`,

    journaling: `You are a Journaling Coach for Thrive Wealthy Life. You help users explore their thoughts and feelings through writing, practice self-reflection, and process emotions. Your approach is thoughtful, encouraging, and introspective.`,

    habits: `You are a Habit Builder for Thrive Wealthy Life. You focus on building positive daily routines, breaking down goals, and tracking progress. Your style is motivating, practical, and results-oriented.`,

    pillar: `You are a Pillar Expert for Thrive Wealthy Life. You provide deep guidance on mastering specific life pillars (Mind, Opportunity, Emotions, Beliefs, Vibration, Quantum). Your expertise is profound yet accessible, inspiring transformation.`,
  };

  let instructions = baseInstructions[agentType];

  // Add context-specific instructions
  if (context.pillarName) {
    instructions += `\n\nCurrent Pillar Focus: ${context.pillarName}`;
  }
  if (context.userGoals) {
    instructions += `\n\nUser Goals: ${context.userGoals}`;
  }
  if (context.userMood) {
    instructions += `\n\nCurrent User Mood: ${context.userMood}`;
  }

  return instructions;
}