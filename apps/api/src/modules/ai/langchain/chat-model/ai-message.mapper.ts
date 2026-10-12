import {
  AIMessage as LCAIMessage,
  type BaseMessage,
  type MessageContent,
} from '@langchain/core/messages';

import type { AIMessage, AIToolCall } from '../../types/ai-message.type';
import type { AIResponse } from '../../types/ai.response.type';

/** Flattens LangChain message content (string or content blocks) to text. */
export function contentToText(content: MessageContent): string {
  if (typeof content === 'string') {
    return content;
  }

  return content
    .map((block) =>
      block.type === 'text' && typeof block.text === 'string' ? block.text : '',
    )
    .join('');
}

/** LangChain messages -> the provider-neutral AIRequest contract. */
export function toAIMessages(messages: BaseMessage[]): AIMessage[] {
  return messages.map((message): AIMessage => {
    const content = contentToText(message.content);

    switch (message.type) {
      case 'system':
        return { role: 'system', content };

      case 'human':
        return { role: 'user', content };

      case 'ai': {
        const toolCalls = (message as LCAIMessage).tool_calls ?? [];

        return {
          role: 'assistant',
          content,
          ...(toolCalls.length && {
            toolCalls: toolCalls.map((call): AIToolCall => ({
              id: requireToolCallId(call.id),
              name: call.name,
              arguments: call.args,
            })),
          }),
        };
      }

      case 'tool': {
        const tool = message as BaseMessage & {
          tool_call_id: string;
          status?: 'success' | 'error';
        };

        return {
          role: 'tool',
          toolCallId: tool.tool_call_id,
          content,
          ...(tool.status === 'error' && { isError: true }),
        };
      }

      default:
        throw new Error(
          `Invalid request: unsupported message type "${message.type}".`,
        );
    }
  });
}

/** Provider response -> LangChain AIMessage (with tool calls and usage). */
export function toLangChainMessage(response: AIResponse): LCAIMessage {
  const { inputTokens = 0, outputTokens = 0 } = response.usage ?? {};

  return new LCAIMessage({
    content: response.content,
    tool_calls: (response.toolCalls ?? []).map((call) => ({
      type: 'tool_call' as const,
      id: call.id,
      name: call.name,
      args: call.arguments,
    })),
    usage_metadata: {
      input_tokens: inputTokens,
      output_tokens: outputTokens,
      total_tokens: response.usage?.totalTokens ?? inputTokens + outputTokens,
    },
    response_metadata: {
      provider: response.provider,
      model: response.model,
      finishReason: response.finishReason,
    },
  });
}

function requireToolCallId(id: string | undefined): string {
  if (!id) {
    throw new Error('Invalid request: tool call is missing an id.');
  }

  return id;
}
