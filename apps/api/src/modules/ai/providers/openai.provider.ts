import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';

import {
  AI_PROVIDER,
  DEFAULT_MAX_TOKENS,
  DEFAULT_MODEL,
  DEFAULT_TEMPERATURE,
} from '../constants/ai.constants';

import { zodTextFormat } from 'openai/helpers/zod.js';
import type {
  FunctionTool,
  ResponseInputItem,
  ResponseOutputItem,
} from 'openai/resources/responses/responses';
import { infer as Infer, ZodTypeAny } from 'zod';
import type { AIToolCall } from '../types/ai-message.type';
import { AIUsageMetadata } from '../types/ai-usage-metadata.type';
import { AIRequest } from '../types/ai.request.type';
import { AIResponse } from '../types/ai.response.type';
import { AIConversation, resolveConversation } from './ai-message.util';
import { AIProvider } from './ai-provider.interface';
import { AIUsageAwareProvider } from './ai-usage-aware-provider.interface';

@Injectable()
export class OpenAIProvider implements AIProvider, AIUsageAwareProvider {
  private readonly client: OpenAI;

  private readonly model: string;

  constructor(private readonly configService: ConfigService) {
    this.client = new OpenAI({
      apiKey: configService.getOrThrow<string>('OPENAI_API_KEY'),
    });

    this.model = configService.get<string>('OPENAI_MODEL') ?? DEFAULT_MODEL;
  }

  async chat(request: AIRequest): Promise<AIResponse> {
    const model = request.model ?? this.model;
    const response = await this.client.responses.create({
      model,
      ...samplingParams(model, request),
      max_output_tokens: request.maxTokens ?? DEFAULT_MAX_TOKENS,
      input: this.toInput(resolveConversation(request)),
      ...(request.tools?.length && { tools: this.toTools(request) }),
    });

    const toolCalls = this.extractToolCalls(response.output);

    return {
      content: response.output_text,
      ...(toolCalls.length && { toolCalls }),

      provider: AI_PROVIDER,

      model,

      finishReason: response.status,

      usage: {
        inputTokens: response.usage?.input_tokens,
        cachedInputTokens: response.usage?.input_tokens_details?.cached_tokens,
        outputTokens: response.usage?.output_tokens,
        reasoningTokens:
          response.usage?.output_tokens_details?.reasoning_tokens,
        totalTokens: response.usage?.total_tokens,
      },
    };
  }

  async structuredOutput<TSchema extends ZodTypeAny>(
    request: AIRequest,
    schema: TSchema,
  ): Promise<import('zod').infer<TSchema>> {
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
    const model = request.model ?? this.model;

    const response = await this.client.responses.parse({
      model,
      ...samplingParams(model, request),
      input: this.toInput(resolveConversation(request)),
      text: {
        format: zodTextFormat(schema, 'ai_response'),
      },
    });

    return {
      data: response.output_parsed as Infer<TSchema>,
      usage: {
        provider: AI_PROVIDER,
        model,
        inputTokens: response.usage?.input_tokens ?? 0,
        cachedInputTokens:
          response.usage?.input_tokens_details?.cached_tokens ?? 0,
        outputTokens: response.usage?.output_tokens ?? 0,
        reasoningTokens:
          response.usage?.output_tokens_details?.reasoning_tokens ?? 0,
        totalTokens: response.usage?.total_tokens ?? 0,
      },
    };
  }

  private toInput(conversation: AIConversation): ResponseInputItem[] {
    const input: ResponseInputItem[] = [];

    if (conversation.system) {
      input.push({ role: 'system', content: conversation.system });
    }

    for (const message of conversation.messages) {
      if (message.role === 'tool') {
        input.push({
          type: 'function_call_output',
          call_id: message.toolCallId,
          output: message.isError
            ? `Error: ${message.content}`
            : message.content,
        });
        continue;
      }

      if (message.role === 'assistant') {
        if (message.content) {
          input.push({ role: 'assistant', content: message.content });
        }

        for (const call of message.toolCalls ?? []) {
          input.push({
            type: 'function_call',
            call_id: call.id,
            name: call.name,
            arguments: JSON.stringify(call.arguments),
          });
        }
        continue;
      }

      input.push({ role: 'user', content: message.content });
    }

    return input;
  }

  private toTools(request: AIRequest): FunctionTool[] {
    return (request.tools ?? []).map((tool) => ({
      type: 'function',
      name: tool.name,
      description: tool.description,
      parameters: tool.parameters,
      strict: false,
    }));
  }

  private extractToolCalls(output: ResponseOutputItem[]): AIToolCall[] {
    return output
      .filter((item) => item.type === 'function_call')
      .map((item) => {
        try {
          return {
            id: item.call_id,
            name: item.name,
            arguments: JSON.parse(item.arguments || '{}') as Record<
              string,
              unknown
            >,
          };
        } catch {
          throw new Error(
            `Failed to parse arguments of tool call "${item.name}".`,
          );
        }
      });
  }
}

/** GPT-5 and later, and the o-series, think before answering. */
export function isReasoningModel(model: string): boolean {
  return /^(gpt-([5-9]|\d{2,})|o\d)/i.test(model);
}

/**
 * Reasoning effort, temperature and the prompt-cache key for one call.
 * GPT-6 models reject `temperature` unless reasoning is `none` (checked
 * live, December 2026), and older models reject `reasoning`, so each model
 * gets only what it accepts. The cache key groups calls of one task, which
 * share their long fixed prefix, onto the same cache.
 */
export function samplingParams(
  model: string,
  request: Pick<AIRequest, 'temperature' | 'reasoningEffort' | 'task'>,
): {
  temperature?: number;
  reasoning?: { effort: NonNullable<AIRequest['reasoningEffort']> };
  prompt_cache_key?: string;
} {
  const cacheKey = request.task && {
    prompt_cache_key: `voyager-${request.task}`,
  };

  if (!isReasoningModel(model)) {
    return {
      temperature: request.temperature ?? DEFAULT_TEMPERATURE,
      ...cacheKey,
    };
  }

  const effort = request.reasoningEffort ?? 'low';

  return {
    reasoning: { effort },
    ...(effort === 'none' &&
      request.temperature !== undefined && {
        temperature: request.temperature,
      }),
    ...cacheKey,
  };
}
