import { Inject, Injectable } from '@nestjs/common';
import { COMPANION_SYSTEM_PROMPT } from '../../prompts/companion.prompt';

import { PromptBuilder } from '../../prompts/prompt.builder';
import { AgentType } from '../../types/agent.type';

import { CompanionDto } from '../../dto/companion.dto';

import type { AIProvider } from '../../providers/ai-provider.interface';
import { AI_PROVIDER_TOKEN } from '../../providers/provider.tokens';
import { AIAgent } from '../interfaces/ai-agent.interface';
import { CompanionResponseSchema } from './companion.schema';

@Injectable()
export class CompanionAgent implements AIAgent<
  CompanionDto,
  ReturnType<typeof CompanionResponseSchema.parse>
> {
  constructor(
    @Inject(AI_PROVIDER_TOKEN)
    private readonly provider: AIProvider,
    private readonly promptBuilder: PromptBuilder,
  ) {}

  async execute(userId: string, dto: CompanionDto) {
    const prompt = await this.promptBuilder.build({
      agent: AgentType.COMPANION,

      userId,

      userPrompt: dto.message,

      context: {
        conversationId: dto.conversationId,

        tripId: dto.tripId,

        ...dto.context,
      },
    });

    return this.provider.structuredOutput(
      {
        ...prompt,

        systemPrompt: [prompt.systemPrompt, COMPANION_SYSTEM_PROMPT].join(
          '\n\n',
        ),
      },

      CompanionResponseSchema,
    );
  }
}
