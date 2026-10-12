export interface AIToolCall {
  /** Provider-generated id; the matching tool message must echo it. */
  id: string;
  name: string;
  arguments: Record<string, unknown>;
}

export interface AIToolDefinition {
  name: string;
  description: string;
  /** JSON schema describing the tool arguments. */
  parameters: Record<string, unknown>;
}

export interface AISystemMessage {
  role: 'system';
  content: string;
}

export interface AIUserMessage {
  role: 'user';
  content: string;
}

export interface AIAssistantMessage {
  role: 'assistant';
  content: string;
  toolCalls?: AIToolCall[];
}

export interface AIToolMessage {
  role: 'tool';
  toolCallId: string;
  content: string;
  isError?: boolean;
}

export type AIMessage =
  AISystemMessage | AIUserMessage | AIAssistantMessage | AIToolMessage;
