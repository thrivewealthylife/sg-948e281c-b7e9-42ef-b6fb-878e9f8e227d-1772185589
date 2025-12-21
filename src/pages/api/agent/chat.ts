import type { NextApiRequest, NextApiResponse } from "next";
import { runWorkflow, type WorkflowInput } from "@/services/agent/twlCoach";
import { AgentInputItem } from "@openai/agents";

/**
 * OPENAI AGENTS SDK ENDPOINT
 * 
 * Uses the TWL Coach Agent defined in services/agent/twlCoach.ts
 * Streams workflow execution steps to show agent reasoning in chat widget.
 */

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const {
      messages,
      userId,
    } = req.body as {
      messages: Array<{ role: string; content: string }>;
      userId?: string;
    };

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "Messages array required" });
    }

    console.log("[agent/chat] 🤖 Request:", {
      messageCount: messages.length,
      userId: userId ? userId.substring(0, 8) : "anonymous"
    });

    // Convert full conversation history to Agent Builder format
    const conversationHistory: AgentInputItem[] = messages.map(msg => {
      if (msg.role === "user") {
        return {
          role: "user",
          content: [{ type: "input_text", text: msg.content }]
        };
      } else {
        return {
          role: "assistant",
          status: "completed",
          content: [{ type: "output_text", text: msg.content }]
        };
      }
    });

    console.log("[agent/chat] 📝 Prepared conversation history:", {
      messageCount: conversationHistory.length,
      lastMessage: messages[messages.length - 1].content.substring(0, 50) + "..."
    });

    // Get the last message as current input
    const lastMessage = messages[messages.length - 1];

    console.log("[agent/chat] 📝 Prepared input:", {
      currentInput: lastMessage.content.substring(0, 50) + "..."
    });

    // Set up SSE streaming
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');

    // Prepare workflow input with FULL conversation history
    const workflowInput: WorkflowInput = {
      conversationHistory: conversationHistory
    };

    // Stream workflow execution
    let stepCount = 0;
    
    // Send initial status
    res.write(`data: ${JSON.stringify({
      type: "status",
      content: "🤖 Connecting to AI Coach..."
    })}\n\n`);

    console.log("[agent/chat] 🌊 Starting workflow execution...");

    // Run the workflow with streaming callback
    const result = await runWorkflow(workflowInput, (event) => {
      stepCount++;
      
      console.log(`[agent/chat] 📤 Streaming event ${stepCount}:`, event.type, event.content?.substring(0, 50));
      
      // Stream each workflow step
      if (event.type === "reasoning") {
        res.write(`data: ${JSON.stringify({
          type: "reasoning",
          step: stepCount,
          content: event.content
        })}\n\n`);
      } else if (event.type === "tool_use") {
        res.write(`data: ${JSON.stringify({
          type: "tool",
          step: stepCount,
          tool: event.tool,
          content: event.content
        })}\n\n`);
      } else if (event.type === "progress") {
        res.write(`data: ${JSON.stringify({
          type: "status",
          content: event.content
        })}\n\n`);
      }
    });

    console.log("[agent/chat] ✅ Workflow completed:", {
      responseLength: result.output_text?.length || 0,
      stepsShown: stepCount
    });

    // Send final response
    res.write(`data: ${JSON.stringify({
      type: "final",
      content: result.output_text || "I'm here to support you.",
      agentType: "coach",
      agentName: "TWL AI Coach"
    })}\n\n`);

    // End stream
    res.write('data: [DONE]\n\n');
    res.end();

  } catch (error) {
    console.error("[agent/chat] ❌ Error:", error);
    console.error("[agent/chat] ❌ Error name:", error instanceof Error ? error.name : "Unknown");
    console.error("[agent/chat] ❌ Error message:", error instanceof Error ? error.message : "Unknown error");
    console.error("[agent/chat] ❌ Stack:", error instanceof Error ? error.stack : "No stack");
    
    // Send error in stream format
    const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
    
    res.write(`data: ${JSON.stringify({
      type: "error",
      content: `❌ ${errorMessage}. Please check your OpenAI API key and workflow configuration.`
    })}\n\n`);
    
    res.write('data: [DONE]\n\n');
    res.end();
  }
}