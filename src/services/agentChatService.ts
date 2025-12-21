/**
 * AGENT CHAT SERVICE - CLEAN IMPLEMENTATION
 * 
 * Direct proxy to OpenAI Agent endpoint.
 * Zero complexity - just message passing.
 */

import { type AgentInputItem } from "@openai/agents";
import { runWorkflow as runLocalWorkflow, type LocalWorkflowInput } from "@/services/agent/twlLocalWorkflow";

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
        content: "Routing to TWL local TypeScript workflow..."
      });

      const workflowInput: LocalWorkflowInput = {
        conversationHistory: history
      };

      const result = await runLocalWorkflow(workflowInput);

      const assistantText = result.output_text || "";

      const assistantItem: AgentInputItem = {
        // minimal shape that satisfies the AgentInputItem union
        type: "message",
        status: "completed",
        role: "assistant",
        content: [{ type: "output_text", text: assistantText }]
      } as AgentInputItem;
      history.push(assistantItem);

      if (assistantText) {
        onToken(assistantText);
      }

      onWorkflowEvent?.({
        type: "status",
        content: "Local workflow completed."
      });

      return { message: assistantText };
    } catch (error) {
      const messageText =
        error instanceof Error ? error.message : "Unknown agent error";

      onWorkflowEvent?.({
        type: "error",
        content: messageText
      });

      return {
        message: "",
        error: messageText
      };
    }
  }

  clearHistory(userId: string) {
    this.histories.delete(userId);
  }
}

export const agentChatService = new AgentChatService();