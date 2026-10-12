export interface ConversationSummary {
  _id: string;
  title: string;
  tripId: string | null;
  messageCount: number;
  lastMessageAt: string;
  createdAt: string;
}

export interface SavedMessage {
  _id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

export interface ConversationDetail {
  conversation: {
    _id: string;
    title: string;
    tripId: string | null;
    lastMessageAt: string;
  };
  messages: SavedMessage[];
}

export interface SendMessageBody {
  message: string;
  /** Omit to start a new conversation. */
  conversationId?: string;
  /** Trip to talk about; only used when starting a conversation. */
  tripId?: string;
}

export interface SendMessageResult {
  /** The assistant's reply. */
  message: string;
  conversationId: string;
  messageId: string;
  createdAt: string;
}

/** A message the traveler sent that the server has not answered yet. */
export interface PendingMessage {
  localId: string;
  content: string;
  status: "sending" | "failed";
  error?: string;
}

export const MAX_MESSAGE_LENGTH = 4000;
