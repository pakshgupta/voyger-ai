import { Inject, Injectable } from '@nestjs/common';

import { PlannerDto } from '../../dto/planner.dto';
import { PromptBuilder } from '../../prompts/prompt.builder';

import type { AIProvider } from '../../providers/ai-provider.interface';
import { AIRequestBuilder } from '../../providers/ai-request.builder';
import { AI_PROVIDER_TOKEN } from '../../providers/provider.tokens';

import { AgentType } from '../../types/agent.type';
import { AIAgent } from '../interfaces/ai-agent.interface';

import { AITask } from '../../types/ai-task.types';
import { PlannerResponse } from './planner.response';
import { PlannerResponseSchema } from './planner.schema';

@Injectable()
export class PlannerAgent implements AIAgent<PlannerDto, PlannerResponse> {
  constructor(
    @Inject(AI_PROVIDER_TOKEN)
    private readonly provider: AIProvider,
    private readonly promptBuilder: PromptBuilder,
    private readonly aiRequestBuilder: AIRequestBuilder,
  ) {}

  async execute(userId: string, dto: PlannerDto): Promise<PlannerResponse> {
    const prompt = await this.promptBuilder.build({
      agent: AgentType.PLANNER,
      userId,
      userPrompt: JSON.stringify(dto),
    });

    const request = this.aiRequestBuilder.build(AITask.PLANNING, {
      systemPrompt: prompt.systemPrompt,
      userPrompt: prompt.userPrompt,
      userId,
      requestId: undefined,
    });

    return this.provider.structuredOutput(request, PlannerResponseSchema);
  }
}
