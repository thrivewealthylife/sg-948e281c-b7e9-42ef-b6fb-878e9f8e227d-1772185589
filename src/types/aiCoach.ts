/**
 * TWL AI Coach Type Definitions
 * Single source of truth for AI coach session system
 */

export type TwlRole = "user" | "assistant" | "system";

/**
 * AI Coach Session (formerly Thread)
 * Represents a conversation session between user and AI coach
 */
export interface TwlAiSession {
  id: string;
  user_id: string;
  title: string | null;
  session_type: "text" | "voice";
  created_at: string;
  updated_at: string;
  ended_at: string | null;
  metadata: Record<string, unknown> | null;
}

/**
 * Alias for backward compatibility
 */
export type TwlAiThread = TwlAiSession;

/**
 * AI Coach Message
 * Individual message within a session
 */
export interface TwlAiMessage {
  id: string;
  session_id: string;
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
  sessionId?: string; // optional - creates new session if not provided
  threadId?: string; // deprecated alias for sessionId
  message: string;
  metadata?: Record<string, unknown>; // context: mood, pipeline, goal, etc.
}

/**
 * Chat Response Metadata
 * Additional data returned after streaming completes
 */
export interface TwlChatMeta {
  sessionId: string;
  suggestions?: string[]; // follow-up prompt suggestions
  debug?: Record<string, unknown>; // optional debug info for development
}

/**
 * Thread/Session List Response
 * Grouped sessions for sidebar display
 */
export interface TwlThreadListResponse {
  today: TwlAiSession[];
  past: TwlAiSession[];
}

/**
 * Session Creation Parameters
 */
export interface CreateSessionParams {
  userId: string;
  title?: string | null;
  sessionType?: "text" | "voice";
  metadata?: Record<string, unknown> | null;
}

// Alias for backward compatibility
export type CreateThreadParams = CreateSessionParams;

/**
 * Message Creation Parameters
 */
export interface AppendMessageParams {
  sessionId: string;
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
 * Session Title Update Parameters
 */
export interface UpdateSessionTitleParams {
  sessionId: string;
  userId: string;
  title: string;
}

// Alias for backward compatibility
export interface UpdateThreadTitleParams {
  threadId: string;
  userId: string;
  title: string;
}

/**
 * Get Messages Parameters
 */
export interface GetMessagesParams {
  sessionId: string;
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
  sessionId: string;
  history: TwlAiMessage[];
  userMessage: string;
  metadata?: Record<string, unknown>;
}