import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import { Injectable } from '@nestjs/common';

import { PlannerDto } from '../../dto/planner.dto';
import { LangChainChatModelFactory } from '../../langchain/chat-model/langchain-chat-model.factory';
import { PromptBuilder } from '../../prompts/prompt.builder';
import { AgentType } from '../../types/agent.type';
import { AITask } from '../../types/ai-task.types';
import { AIAgent } from '../interfaces/ai-agent.interface';
import { PlannerResponse } from './planner.response';
import { PlannerResponseSchema } from './planner.schema';

@Injectable()
export class PlannerAgent implements AIAgent<PlannerDto, PlannerResponse> {
  constructor(
    private readonly promptBuilder: PromptBuilder,
    private readonly chatModelFactory: LangChainChatModelFactory,
  ) {}

  async execute(userId: string, dto: PlannerDto): Promise<PlannerResponse> {
    const prompt = await this.promptBuilder.build({
      agent: AgentType.PLANNER,
      userId,
      userPrompt: JSON.stringify(dto),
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
