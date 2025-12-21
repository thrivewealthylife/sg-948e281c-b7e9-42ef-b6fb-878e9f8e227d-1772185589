/**
 * AGENT CHAT SERVICE - REMOTE WORKFLOW
 * 
 * Routes to OpenAI Agent Builder workflow.
 * Uses your configured agent from Agent Builder (no local TypeScript logic).
 */

import { type AgentInputItem } from "@openai/agents";
import { runWorkflow, type WorkflowInput } from "@/services/agent/twlCoach";

export type AgentWorkflowEvent = {
  type: "reasoning" | "tool" | "status" | "error";
  step?: number;
  content: string;
};

class AgentChatService {
  private histories: Map<string, AgentInputItem[]> = new Map();

  private getHistory(userId: string): AgentInputItem[] {
    if (!this.histories.has(userId)) {
      this.histories.set(userId, []);
    }
    return this.histories.get(userId)!;
  }

  async sendMessageStream(
    message: string,
    userId: string,
    onToken: (chunk: string) => void,
    onWorkflowEvent?: (event: AgentWorkflowEvent) => void
  ): Promise<{ message: string; error?: string }> {
    try {
      const history = this.getHistory(userId);

      // Push new user message into history
      const userItem: AgentInputItem = {
        role: "user",
        content: [{ type: "input_text", text: message }]
      };
      history.push(userItem);

      onWorkflowEvent?.({
        type: "status",
        content: "🌐 Connecting to OpenAI Agent Builder workflow..."
      });

      const workflowInput: WorkflowInput = {
        conversationHistory: history
      };

      // Call remote workflow (OpenAI Agent Builder)
      const result = await runWorkflow(workflowInput, (event) => {
        // Map workflow events to our format
        let type: "reasoning" | "tool" | "status" | "error" = "status";
        
        if (event.type === "reasoning") {
          type = "reasoning";
        } else if (event.type === "tool_use") {
          type = "tool";
        } else if (event.type === "progress") {
          type = "status";
        }

        onWorkflowEvent?.({
          type,
          content: event.content
        });
      });

      const assistantText = result.output_text || "";

      // Store assistant response in history
      const assistantItem: AgentInputItem = {
        type: "message",
        status: "completed",
        role: "assistant",
        content: [{ type: "output_text", text: assistantText }]
      } as AgentInputItem;
      history.push(assistantItem);

      // Stream the response token by token for smooth UI
      if (assistantText) {
        // Simulate streaming for better UX (since remote workflow returns full response)
        const words = assistantText.split(" ");
        for (const word of words) {
          onToken(word + " ");
          // Small delay to simulate streaming
          await new Promise(resolve => setTimeout(resolve, 30));
        }
      }

      onWorkflowEvent?.({
        type: "status",
        content: "✅ Agent Builder workflow completed successfully"
      });

      return { message: assistantText };
    } catch (error) {
      const messageText =
        error instanceof Error ? error.message : "Unknown agent error";

      console.error("[Agent Chat Service] Error:", messageText);

      onWorkflowEvent?.({
        type: "error",
        content: `❌ ${messageText}`
      });

      return {
        message: "",
        error: messageText
      };
    }
  }

  clearHistory(userId: string) {
    this.histories.delete(userId);
    console.log(`[Agent Chat Service] Cleared history for user: ${userId}`);
  }
}

export const agentChatService = new AgentChatService();