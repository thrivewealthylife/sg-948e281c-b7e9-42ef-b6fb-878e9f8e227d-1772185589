/**
 * Agent Orchestrator Service
 * 
 * Manages multiple AI agents and coordinates handoffs between them
 * Provides intelligent agent selection based on user intent and context
 */

export type AgentType = "coach" | "meditation" | "journaling" | "habits" | "pillar";

export interface AgentContext {
  userId?: string;
  pillarName?: string;
  userGoals?: string;
  userMood?: string;
  currentExercise?: string;
  sessionType?: string;
  [key: string]: any;
}

export interface AgentMessage {
  role: "user" | "assistant";
  content: string;
  timestamp?: Date;
}

export interface AgentResponse {
  message: string;
  agentType: AgentType;
  agentName: string;
  suggestedHandoff?: {
    toAgent: AgentType;
    reason: string;
  };
}

/**
 * Analyze user message to determine best agent for the conversation
 */
export function determineOptimalAgent(
  message: string,
  currentContext: AgentContext
): AgentType {
  const lowercaseMessage = message.toLowerCase();

  // Meditation-related keywords
  if (
    lowercaseMessage.includes("meditat") ||
    lowercaseMessage.includes("mindful") ||
    lowercaseMessage.includes("breath") ||
    lowercaseMessage.includes("relax") ||
    lowercaseMessage.includes("calm") ||
    lowercaseMessage.includes("peace")
  ) {
    return "meditation";
  }

  // Journaling-related keywords
  if (
    lowercaseMessage.includes("journal") ||
    lowercaseMessage.includes("write") ||
    lowercaseMessage.includes("reflect") ||
    lowercaseMessage.includes("thought") ||
    lowercaseMessage.includes("feeling")
  ) {
    return "journaling";
  }

  // Habits-related keywords
  if (
    lowercaseMessage.includes("habit") ||
    lowercaseMessage.includes("routine") ||
    lowercaseMessage.includes("daily") ||
    lowercaseMessage.includes("consistency") ||
    lowercaseMessage.includes("track")
  ) {
    return "habits";
  }

  // Pillar-specific content
  if (
    currentContext.pillarName ||
    lowercaseMessage.includes("pillar") ||
    lowercaseMessage.includes("master") ||
    lowercaseMessage.includes("belief") ||
    lowercaseMessage.includes("vibration")
  ) {
    return "pillar";
  }

  // Default to main coach
  return "coach";
}

/**
 * Call agent endpoint with proper configuration
 */
export async function callAgent(
  messages: AgentMessage[],
  agentType: AgentType,
  context: AgentContext,
  options: {
    stream?: boolean;
    temperature?: number;
    onChunk?: (chunk: string) => void;
  } = {}
): Promise<AgentResponse> {
  const { stream = true, temperature = 0.7, onChunk } = options;

  try {
    const response = await fetch("/api/agent/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messages,
        userId: context.userId,
        agentType,
        temperature,
        stream,
        context,
      }),
    });

    if (!response.ok) {
      throw new Error(`Agent call failed: ${response.statusText}`);
    }

    if (stream && response.body) {
      // Handle streaming response
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let accumulatedMessage = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split("\n");

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const data = line.slice(6);
            if (data === "[DONE]") continue;

            try {
              const parsed = JSON.parse(data);
              if (parsed.content) {
                accumulatedMessage += parsed.content;
                onChunk?.(parsed.content);
              }
            } catch (e) {
              // Skip invalid JSON
            }
          }
        }
      }

      return {
        message: accumulatedMessage,
        agentType,
        agentName: getAgentName(agentType),
      };
    } else {
      // Handle non-streaming response
      const data = await response.json();
      return {
        message: data.message,
        agentType,
        agentName: data.agentName || getAgentName(agentType),
      };
    }
  } catch (error) {
    console.error("[Agent Orchestrator] Error:", error);
    throw error;
  }
}

/**
 * Smart agent handoff - switches to a more appropriate agent if needed
 */
export function suggestAgentHandoff(
  currentAgent: AgentType,
  userMessage: string,
  context: AgentContext
): { shouldHandoff: boolean; toAgent?: AgentType; reason?: string } {
  const optimalAgent = determineOptimalAgent(userMessage, context);

  if (optimalAgent !== currentAgent) {
    return {
      shouldHandoff: true,
      toAgent: optimalAgent,
      reason: getHandoffReason(currentAgent, optimalAgent),
    };
  }

  return { shouldHandoff: false };
}

/**
 * Get agent display name
 */
function getAgentName(agentType: AgentType): string {
  const names = {
    coach: "TWL Life Coach",
    meditation: "Meditation Guide",
    journaling: "Journaling Coach",
    habits: "Habit Builder",
    pillar: "Pillar Expert",
  };
  return names[agentType];
}

/**
 * Get handoff reason message
 */
function getHandoffReason(fromAgent: AgentType, toAgent: AgentType): string {
  return `Transferring you from ${getAgentName(fromAgent)} to ${getAgentName(toAgent)} for specialized support in this area.`;
}

/**
 * Multi-agent conversation flow
 * Manages a conversation that may involve multiple agents
 */
export class AgentConversation {
  private messages: AgentMessage[] = [];
  private currentAgent: AgentType = "coach";
  private context: AgentContext;

  constructor(context: AgentContext = {}) {
    this.context = context;
  }

  async sendMessage(
    userMessage: string,
    options: {
      stream?: boolean;
      onChunk?: (chunk: string) => void;
      autoHandoff?: boolean;
    } = {}
  ): Promise<AgentResponse> {
    const { stream = true, onChunk, autoHandoff = true } = options;

    // Add user message to history
    this.messages.push({
      role: "user",
      content: userMessage,
      timestamp: new Date(),
    });

    // Check if we should handoff to a different agent
    if (autoHandoff) {
      const handoff = suggestAgentHandoff(this.currentAgent, userMessage, this.context);
      if (handoff.shouldHandoff && handoff.toAgent) {
        console.log(`[Agent Conversation] Handoff: ${this.currentAgent} → ${handoff.toAgent}`);
        this.currentAgent = handoff.toAgent;
      }
    }

    // Call the current agent
    const response = await callAgent(
      this.messages,
      this.currentAgent,
      this.context,
      { stream, onChunk }
    );

    // Add assistant response to history
    this.messages.push({
      role: "assistant",
      content: response.message,
      timestamp: new Date(),
    });

    return response;
  }

  switchAgent(newAgent: AgentType) {
    this.currentAgent = newAgent;
  }

  updateContext(updates: Partial<AgentContext>) {
    this.context = { ...this.context, ...updates };
  }

  getCurrentAgent(): AgentType {
    return this.currentAgent;
  }

  getMessages(): AgentMessage[] {
    return [...this.messages];
  }

  clearHistory() {
    this.messages = [];
  }
}