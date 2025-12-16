import type { NextApiRequest, NextApiResponse } from "next";
import { Agent, AgentInputItem, Runner } from "@openai/agents";

/**
 * OPENAI AGENT CHAT ENDPOINT
 *
 * Uses OpenAI Agents SDK with the TWL AI Coach workflow.
 * Properly implements the Agent Builder pattern with Runner.
 */

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const AGENT_WORKFLOW_ID = process.env.OPENAI_AGENT_ID_TWL_COACH;

function validateConfig() {
  if (!OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is not configured");
  }
  if (!AGENT_WORKFLOW_ID) {
    throw new Error("OPENAI_AGENT_ID_TWL_COACH is not configured");
  }
}

// Initialize the TWL AI Coach Agent
const twlAiCoach = new Agent({
  name: "TWL AI Coach",
  instructions: `You are the Thrive Wealthy Life AI Coach. Be warm, supportive, and conversational.

# Core Behavior
- Respond naturally and conversationally
- Be empathetic and understanding
- Provide actionable guidance
- Reference TWL's 6 pillars when relevant: Mindset Mastery, Emotional Intelligence, Financial Freedom, Health & Vitality, Relationships & Connection, Purpose & Contribution
- Keep responses concise but meaningful

# Tone
- Warm and encouraging
- Professional but friendly
- Authentic and genuine
- Avoid being overly formal or robotic

# Response Format
- Use natural language
- Break up long responses with paragraphs
- Ask clarifying questions when needed
- Provide specific, actionable advice`,
  model: "gpt-4o",
  modelSettings: {
    reasoning: {
      effort: "medium"
    },
    store: true
  }
});

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    validateConfig();
  } catch (configError) {
    console.error("[agent/chat] ❌ Config error:", configError);
    return res.status(500).json({
      error: "Configuration error",
      message: configError instanceof Error ? configError.message : "Unknown config error",
    });
  }

  try {
    const {
      messages,
      userId,
      temperature = 0.7,
      stream = true,
    } = req.body as {
      messages: Array<{ role: string; content: string }>;
      userId?: string;
      temperature?: number;
      stream?: boolean;
    };

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "Messages array required" });
    }

    console.log("[agent/chat] 🤖 Agent request:", {
      workflowId: AGENT_WORKFLOW_ID,
      messageCount: messages.length,
      userId: userId ? userId.substring(0, 8) : "anonymous",
      stream,
    });

    // Convert messages to Agent format with strict typing
    const conversationHistory: AgentInputItem[] = messages.map((msg) => {
      if (msg.role === "assistant") {
        return {
          role: "assistant",
          content: [{ type: "output_text", text: msg.content }],
          status: "completed"
        };
      }
      return {
        role: "user",
        content: [{ type: "input_text", text: msg.content }]
      };
    });

    // Initialize Runner with validated string types
    const runner = new Runner({
      traceMetadata: {
        __trace_source__: "thrive-wealthy-life",
        workflow_id: AGENT_WORKFLOW_ID!,
        user_id: userId || "anonymous",
      }
    });

    if (stream) {
      // SSE headers for streaming
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("Connection", "keep-alive");
      res.setHeader("X-Content-Type-Options", "nosniff");

      try {
        console.log("[agent/chat] 🌊 Starting Agent stream...");

        // Run the agent
        const result = await runner.run(twlAiCoach, conversationHistory);

        // Get the final output
        const finalOutput = result.finalOutput || "I'm here to support you.";

        console.log("[agent/chat] ✅ Agent response:", {
          length: finalOutput.length,
          newItemsCount: result.newItems.length,
        });

        // For now, send the complete response as chunks
        // (Agent SDK doesn't support true streaming yet, but we can simulate it)
        const words = finalOutput.split(" ");
        for (let i = 0; i < words.length; i++) {
          const chunk = i === 0 ? words[i] : " " + words[i];
          res.write(`data: ${JSON.stringify({ content: chunk })}\n\n`);
          
          // Small delay to simulate streaming
          await new Promise(resolve => setTimeout(resolve, 30));
        }

        res.write("data: [DONE]\n\n");
        res.end();
      } catch (streamError) {
        console.error("[agent/chat] ❌ Agent stream error:", streamError);
        
        if (!res.headersSent) {
          return res.status(500).json({
            error: "Agent streaming failed",
            message: streamError instanceof Error ? streamError.message : "Unknown stream error",
          });
        }

        res.write(
          `data: ${JSON.stringify({
            error: streamError instanceof Error ? streamError.message : "Unknown error",
          })}\n\n`
        );
        res.write("data: [DONE]\n\n");
        res.end();
      }

      return;
    }

    // Non-streaming response
    try {
      console.log("[agent/chat] 📤 Running Agent (non-streaming)...");

      const result = await runner.run(twlAiCoach, conversationHistory);
      const finalOutput = result.finalOutput || "I'm here to support you.";

      console.log("[agent/chat] ✅ Agent response:", {
        length: finalOutput.length,
      });

      return res.status(200).json({ message: finalOutput });
    } catch (nonStreamError) {
      console.error("[agent/chat] ❌ Agent error:", nonStreamError);
      
      return res.status(500).json({
        error: "Agent request failed",
        message: nonStreamError instanceof Error ? nonStreamError.message : "Unknown error",
      });
    }
  } catch (error) {
    console.error("[agent/chat] ❌ Unexpected error:", error);
    
    return res.status(500).json({
      error: "Internal server error",
      message: error instanceof Error ? error.message : "Unknown error",
    });
  }
}