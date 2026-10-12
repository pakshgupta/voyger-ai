import Anthropic from '@anthropic-ai/sdk';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { infer as Infer, ZodTypeAny } from 'zod';
import type { AIToolCall } from '../types/ai-message.type';
import { AIUsageMetadata } from '../types/ai-usage-metadata.type';
import type { AIRequest } from '../types/ai.request.type';
import type { AIResponse } from '../types/ai.response.type';
import { AIConversation, resolveConversation } from './ai-message.util';
import type { AIProvider } from './ai-provider.interface';
import { AIUsageAwareProvider } from './ai-usage-aware-provider.interface';

@Injectable()
export class AnthropicProvider implements AIProvider, AIUsageAwareProvider {
  private readonly client: Anthropic;
  private readonly model: string;

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('ANTHROPIC_API_KEY');

    if (!apiKey) {
      throw new Error('ANTHROPIC_API_KEY is not configured.');
    }

    this.client = new Anthropic({
      apiKey,
    });

    this.model =
      this.configService.get<string>('ANTHROPIC_MODEL') ??
      'claude-sonnet-4-20250514';
  }

  async chat(request: AIRequest): Promise<AIResponse> {
    const model = request.model ?? this.model;
    const conversation = resolveConversation(request);
    const response = await this.client.messages.create({
      model,
      max_tokens: request.maxTokens ?? 2048,
      temperature: request.temperature ?? 0.2,
      ...(conversation.system && { system: conversation.system }),
      messages: this.toMessages(conversation),
      ...(request.tools?.length && {
        tools: request.tools.map((tool) => ({
          name: tool.name,
          description: tool.description,
          input_schema: tool.parameters as Anthropic.Tool.InputSchema,
        })),
      }),
    });

    const content = response.content
      .filter((block): block is Anthropic.TextBlock => block.type === 'text')
      .map((block) => block.text)
      .join('');

    const toolCalls: AIToolCall[] = response.content
      .filter(
        (block): block is Anthropic.ToolUseBlock => block.type === 'tool_use',
      )
      .map((block) => ({
        id: block.id,
        name: block.name,
        arguments: (block.input ?? {}) as Record<string, unknown>,
      }));

    return {
      content,
      ...(toolCalls.length && { toolCalls }),
      provider: 'anthropic',
      model,
      finishReason: response.stop_reason ?? 'unknown',
      usage: {
        inputTokens: response.usage.input_tokens,
        outputTokens: response.usage.output_tokens,
        totalTokens: response.usage.input_tokens + response.usage.output_tokens,
      },
    };
  }

  async structuredOutput<TSchema extends ZodTypeAny>(
    request: AIRequest,
    schema: TSchema,
  ): Promise<Infer<TSchema>> {
    const result = await this.structuredOutputWithUsage(request, schema);

    return result.data;
  }
  async structuredOutputWithUsage<TSchema extends ZodTypeAny>(
    request: AIRequest,
    schema: TSchema,
  ): Promise<{
    data: Infer<TSchema>;
    usage: AIUsageMetadata;
  }> {
    const response = await this.chat(request);

    try {
      const parsed: unknown = JSON.parse(response.content);

      return {
        data: schema.parse(parsed) as Infer<TSchema>,
        usage: {
          provider: 'anthropic',
          model: response.model,
          inputTokens: response.usage?.inputTokens ?? 0,
          outputTokens: response.usage?.outputTokens ?? 0,
          totalTokens: response.usage?.totalTokens ?? 0,
        },
      };
    } catch {
      throw new Error('Anthropic returned invalid structured output.');
    }
  }

  /**
   * Anthropic needs strictly alternating roles, and every tool_result for
   * one assistant turn must sit in the single user message that follows it,
   * so consecutive user/tool messages are merged into one user turn.
   */
  private toMessages(conversation: AIConversation): Anthropic.MessageParam[] {
    const out: Anthropic.MessageParam[] = [];

    const pushUser = (block: Anthropic.ContentBlockParam) => {
      const last = out[out.length - 1];

      if (last?.role === 'user' && Array.isArray(last.content)) {
        last.content.push(block);
        return;
      }

      out.push({ role: 'user', content: [block] });
    };

    for (const message of conversation.messages) {
      if (message.role === 'user') {
        pushUser({ type: 'text', text: message.content });
      } else if (message.role === 'tool') {
        pushUser({
          type: 'tool_result',
          tool_use_id: message.toolCallId,
          content: message.content,
          ...(message.isError && { is_error: true }),
        });
      } else {
        const blocks: Anthropic.ContentBlockParam[] = [];

        if (message.content) {
          blocks.push({ type: 'text', text: message.content });
        }

        for (const call of message.toolCalls ?? []) {
          blocks.push({
            type: 'tool_use',
            id: call.id,
            name: call.name,
            input: call.arguments,
          });
        }

        if (blocks.length) {
          out.push({ role: 'assistant', content: blocks });
        }
      }
    }

    return out;
  }
}
