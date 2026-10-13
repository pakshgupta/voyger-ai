import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import { Injectable } from '@nestjs/common';

import { PlannerDto } from '../../dto/planner.dto';
import { LangChainChatModelFactory } from '../../langchain/chat-model/langchain-chat-model.factory';
import { PromptBuilder } from '../../prompts/prompt.builder';
import { AgentType } from '../../types/agent.type';
import { AITask } from '../../types/ai-task.types';
import { AIAgent } from '../interfaces/ai-agent.interface';
import {
  buildPlannerPrompt,
  type PlannerGrounding,
  type PlannerRevision,
} from './planner.prompt';
import { PlannerResponseSchema, type PlannerResponse } from './planner.schema';

export type { PlannerGrounding, PlannerRevision };

@Injectable()
export class PlannerAgent implements AIAgent<PlannerDto, PlannerResponse> {
  constructor(
    private readonly promptBuilder: PromptBuilder,
    private readonly chatModelFactory: LangChainChatModelFactory,
  ) {}

  /**
   * `grounding` is real venue data to build the plan from; `revision` says
   * what to fix when redoing a draft.
   */
  async execute(
    userId: string,
    dto: PlannerDto,
    revision?: PlannerRevision,
    grounding?: PlannerGrounding,
  ): Promise<PlannerResponse> {
    const prompt = await this.promptBuilder.build({
      agent: AgentType.PLANNER,
      userId,
      userPrompt: buildPlannerPrompt({ request: dto, grounding, revision }),
    });

    return this.chatModelFactory
      .create({ task: AITask.PLANNING, userId })
      .structured(PlannerResponseSchema)
      .invoke([
        new SystemMessage(prompt.systemPrompt),
        new HumanMessage(prompt.userPrompt),
      ]);
  }
}
