import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { COMPANION_SYSTEM_PROMPT } from '../../prompts/companion.prompt';

import { PromptBuilder } from '../../prompts/prompt.builder';
import { AgentType } from '../../types/agent.type';

import { CompanionDto } from '../../dto/companion.dto';

import type { AIProvider } from '../../providers/ai-provider.interface';
import { AI_PROVIDER_TOKEN } from '../../providers/provider.tokens';
import { ToolExecutionService } from '../../tools/tool-execution.service';
import { AIAgent } from '../interfaces/ai-agent.interface';
import { CompanionResponseSchema } from './companion.schema';
import { CompanionToolDecisionSchema } from './companion.tool-decision.schema';

@Injectable()
export class CompanionAgent implements AIAgent<
  CompanionDto,
  z.infer<typeof CompanionResponseSchema>
> {
  constructor(
    @Inject(AI_PROVIDER_TOKEN)
    private readonly provider: AIProvider,
    private readonly promptBuilder: PromptBuilder,
    private readonly toolExecutionService: ToolExecutionService,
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

    const decision = await this.provider.structuredOutput(
      {
        systemPrompt: [prompt.systemPrompt, COMPANION_SYSTEM_PROMPT].join(
          '\n\n',
        ),
        userPrompt: prompt.userPrompt,
      },

      CompanionToolDecisionSchema,
    );

    let toolResult: unknown;
    if (decision.requiresTool) {
      if (!decision.toolName) {
        throw new Error(
          'Companion requested a tool but did not provide a tool name.',
        );
      }
      toolResult = await this.toolExecutionService.execute(
        decision.toolName,

        userId,

        decision.toolInput ?? {},
      );
    }

    const finalPrompt = {
      systemPrompt: [
        prompt.systemPrompt,

        `## Tool Result
        ${
          toolResult === undefined
            ? 'No tool was used.'
            : JSON.stringify(toolResult, null, 2)
        }`,
      ].join('\n\n'),

      userPrompt: dto.message,
    };
    return this.provider.structuredOutput(finalPrompt, CompanionResponseSchema);
  }
}
