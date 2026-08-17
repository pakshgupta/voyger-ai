import { Injectable } from '@nestjs/common';

import { PlannerAgent } from './agents/planner/planner.agent';
import { ChatDto } from './dto/chat.dto';
import { PlannerDto } from './dto/planner.dto';
import { CHAT_SYSTEM_PROMPT } from './prompts/chat.prompt';
import { OpenAIProvider } from './providers/openai.provider';

@Injectable()
export class AIService {
  constructor(
    private readonly provider: OpenAIProvider,
    private readonly plannerAgent: PlannerAgent,
  ) {}

  async chat(dto: ChatDto) {
    return this.provider.chat({
      systemPrompt: CHAT_SYSTEM_PROMPT,
      userPrompt: dto.message,
    });
  }

  async plan(userId: string, dto: PlannerDto) {
    return this.plannerAgent.execute(userId, dto);
  }
}
