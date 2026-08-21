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
import { infer as Infer, ZodTypeAny } from 'zod';
import { AIUsageMetadata } from '../types/ai-usage-metadata.type';
import { AIRequest } from '../types/ai.request.type';
import { AIResponse } from '../types/ai.response.type';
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
      temperature: request.temperature ?? DEFAULT_TEMPERATURE,
      max_output_tokens: request.maxTokens ?? DEFAULT_MAX_TOKENS,
      input: [
        {
          role: 'system',
          content: request.systemPrompt,
        },
        {
          role: 'user',
          content: request.userPrompt,
        },
      ],
    });

    return {
      content: response.output_text,

      provider: AI_PROVIDER,

      model,

      finishReason: response.status,

      usage: {
        inputTokens: response.usage?.input_tokens,

        outputTokens: response.usage?.output_tokens,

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
      input: [
        {
          role: 'system',
          content: request.systemPrompt,
        },

        {
          role: 'user',
          content: request.userPrompt,
        },
      ],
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
        outputTokens: response.usage?.output_tokens ?? 0,
        totalTokens: response.usage?.total_tokens ?? 0,
      },
    };
  }
}
