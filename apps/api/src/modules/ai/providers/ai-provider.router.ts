import { Inject, Injectable, Logger } from '@nestjs/common';

import { infer as Infer, ZodTypeAny } from 'zod';

import type { AIRequest } from '../types/ai.request.type';
import type { AIResponse } from '../types/ai.response.type';
import type { AIProvider } from './ai-provider.interface';

import { ANTHROPIC_AI_PROVIDER, OPENAI_AI_PROVIDER } from './provider.tokens';

@Injectable()
export class AIProviderRouter implements AIProvider {
  private readonly logger = new Logger(AIProviderRouter.name);

  constructor(
    @Inject(OPENAI_AI_PROVIDER)
    private readonly primary: AIProvider,

    @Inject(ANTHROPIC_AI_PROVIDER)
    private readonly fallback: AIProvider,
  ) {}

  async chat(request: AIRequest): Promise<AIResponse> {
    try {
      return await this.primary.chat(request);
    } catch (error) {
      this.logger.warn(
        `Primary AI provider failed. Falling back to secondary provider.${error}`,
      );

      return await this.fallback.chat(request);
    }
  }

  async structuredOutput<TSchema extends ZodTypeAny>(
    request: AIRequest,
    schema: TSchema,
  ): Promise<Infer<TSchema>> {
    try {
      return await this.primary.structuredOutput(request, schema);
    } catch (error) {
      this.logger.warn(
        `Primary AI provider structured output failed. Falling back to secondary provider.${error}`,
      );

      return await this.fallback.structuredOutput(request, schema);
    }
  }
}
