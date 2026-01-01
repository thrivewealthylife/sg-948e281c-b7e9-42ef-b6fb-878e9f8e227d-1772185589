/**
 * TWL AI Coach Type Definitions
 * Single source of truth for AI coach threading system
 */

export type TwlRole = "user" | "assistant" | "system";

/**
 * AI Coach Thread
 * Represents a conversation thread between user and AI coach
 */
export interface TwlAiThread {
  id: string;
  user_id: string;
  title: string | null;
  created_at: string;
  updated_at: string;
  metadata: Record<string, unknown> | null;
}

/**
 * AI Coach Message
 * Individual message within a thread
 */
export interface TwlAiMessage {
  id: string;
  thread_id: string;
  user_id: string | null; // null for assistant messages
  role: TwlRole;
  content: string;
  created_at: string;
  metadata: Record<string, unknown> | null;
}

/**
 * Chat Request Payload
 * Sent from frontend to /api/agent/chat
 */
export interface TwlChatRequest {
  threadId?: string; // optional - creates new thread if not provided
  message: string;
  metadata?: Record<string, unknown>; // context: mood, pipeline, goal, etc.
}

/**
 * Chat Response Metadata
 * Additional data returned after streaming completes
 */
export interface TwlChatMeta {
  threadId: string;
  suggestions?: string[]; // follow-up prompt suggestions
  debug?: Record<string, unknown>; // optional debug info for development
}

/**
 * Thread List Response
 * Grouped threads for sidebar display
 */
export interface TwlThreadListResponse {
  today: TwlAiThread[];
  past: TwlAiThread[];
}

/**
 * Thread Creation Parameters
 */
export interface CreateThreadParams {
  userId: string;
  title?: string | null;
  metadata?: Record<string, unknown> | null;
}

/**
 * Message Creation Parameters
 */
export interface AppendMessageParams {
  threadId: string;
  userId: string | null;
  role: TwlRole;
  content: string;
  metadata?: Record<string, unknown> | null;
}

/**
 * Message Update Parameters
 */
export interface UpdateMessageParams {
  messageId: string;
  userId: string;
  content?: string;
  metadata?: Record<string, unknown> | null;
}

/**
 * Thread Title Update Parameters
 */
export interface UpdateThreadTitleParams {
  threadId: string;
  userId: string;
  title: string;
}

/**
 * Get Messages Parameters
 */
export interface GetMessagesParams {
  threadId: string;
  limit?: number;
  offset?: number;
}

/**
 * Streaming Workflow Result
 * Returned by runTwlWorkflowStream
 */
export interface TwlWorkflowStreamResult {
  stream: AsyncIterable<string>;
  suggestionsPromise: Promise<string[]>;
  titlePromise: Promise<string | null>;
}

/**
 * Workflow Execution Context
 */
export interface TwlWorkflowContext {
  userId: string;
  threadId: string;
  history: TwlAiMessage[];
  userMessage: string;
  metadata?: Record<string, unknown>;
}