import { Inject, Injectable } from '@nestjs/common';
import { PlannerDto } from '../../dto/planner.dto';
import { CHAT_SYSTEM_PROMPT } from '../../prompts/chat.prompt';
import type { AIProvider } from '../../providers/ai-provider.interface';
import { AI_PROVIDER_TOKEN } from '../../providers/provider.tokens';
import { BaseAgent } from '../base.agent';
import { buildPlannerPrompt } from './planner.prompt';
import { PlannerResponse } from './planner.response';
import { PlannerResponseSchema } from './planner.schema';

@Injectable()
export class PlannerAgent extends BaseAgent<PlannerDto, PlannerResponse> {
  constructor(
    @Inject(AI_PROVIDER_TOKEN)
    provider: AIProvider,
  ) {
    super(provider);
  }

  async execute(dto: PlannerDto): Promise<PlannerResponse> {
    return this.provider.structuredOutput(
      {
        systemPrompt: CHAT_SYSTEM_PROMPT,
        userPrompt: buildPlannerPrompt(dto),
      },
      PlannerResponseSchema,
    );
  }
}
