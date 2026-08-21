import Anthropic from '@anthropic-ai/sdk';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { infer as Infer, ZodTypeAny } from 'zod';

import type { AIRequest } from '../types/ai.request.type';
import type { AIResponse } from '../types/ai.response.type';
import type { AIProvider } from './ai-provider.interface';

@Injectable()
export class AnthropicProvider implements AIProvider {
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
    const response = await this.client.messages.create({
      model,
      max_tokens: request.maxTokens ?? 2048,
      temperature: request.temperature ?? 0.2,
      system: request.systemPrompt,
      messages: [
        {
          role: 'user',
          content: request.userPrompt,
        },
      ],
    });

    const content = response.content
      .filter((block): block is Anthropic.TextBlock => block.type === 'text')
      .map((block) => block.text)
      .join('');

    return {
      content,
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
    const response = await this.chat(request);

    try {
      const parsed: unknown = JSON.parse(response.content);

      return schema.parse(parsed) as Infer<TSchema>;
    } catch {
      throw new Error('Anthropic returned invalid structured output.');
    }
  }
}
