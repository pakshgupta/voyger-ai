import type {
  AIAssistantMessage,
  AIMessage,
  AIToolMessage,
  AIUserMessage,
} from '../types/ai-message.type';
import type { AIRequest } from '../types/ai.request.type';

export type AIConversationMessage =
  AIUserMessage | AIAssistantMessage | AIToolMessage;

export interface AIConversation {
  system?: string;
  messages: AIConversationMessage[];
}

/**
 * Normalises a request into one provider-neutral shape.
 *
 * `messages` wins when present; otherwise the legacy
 * `systemPrompt` / `userPrompt` pair is used. Error messages contain
 * "invalid request" so retry and fallback policies treat them as permanent.
 */
export function resolveConversation(request: AIRequest): AIConversation {
  const source: AIMessage[] = request.messages?.length
    ? request.messages
    : legacyMessages(request);

  const systemParts: string[] = request.systemPrompt
    ? [request.systemPrompt]
    : [];
  const messages: AIConversationMessage[] = [];

  for (const message of source) {
    if (message.role === 'system') {
      systemParts.push(message.content);
    } else {
      messages.push(message);
    }
  }

  if (messages.length === 0) {
    throw new Error('Invalid request: at least one non-system message needed.');
  }

  validateToolFlow(messages, request);

  return {
    system: systemParts.length ? systemParts.join('\n\n') : undefined,
    messages,
  };
}

function legacyMessages(request: AIRequest): AIMessage[] {
  if (request.userPrompt === undefined) {
    throw new Error('Invalid request: provide `messages` or `userPrompt`.');
  }

  return [{ role: 'user', content: request.userPrompt }];
}

function validateToolFlow(
  messages: AIConversationMessage[],
  request: AIRequest,
): void {
  const pending = new Set<string>();
  let usesToolCalls = false;

  for (const message of messages) {
    if (message.role === 'tool') {
      if (!pending.delete(message.toolCallId)) {
        throw new Error(
          `Invalid request: tool result "${message.toolCallId}" has no matching tool call.`,
        );
      }
      continue;
    }

    if (pending.size > 0) {
      throw new Error(
        'Invalid request: tool calls must be answered before the next message.',
      );
    }

    if (message.role === 'assistant' && message.toolCalls?.length) {
      usesToolCalls = true;
      for (const call of message.toolCalls) {
        pending.add(call.id);
      }
    }
  }

  if (pending.size > 0) {
    throw new Error('Invalid request: tool calls are missing tool results.');
  }

  if (usesToolCalls && !request.tools?.length) {
    throw new Error(
      'Invalid request: `tools` are required when messages contain tool calls.',
    );
  }
}
