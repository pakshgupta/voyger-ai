import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import { Injectable } from '@nestjs/common';
import { z } from 'zod';

import { CompanionDto } from '../../dto/companion.dto';
import { runToolCallingLoop } from '../../langchain/agent/tool-calling-loop';
import { LangChainChatModelFactory } from '../../langchain/chat-model/langchain-chat-model.factory';
import { LangChainToolAdapter } from '../../langchain/tools/langchain-tool.adapter';
import { COMPANION_SYSTEM_PROMPT } from '../../prompts/companion.prompt';
import { PromptBuilder } from '../../prompts/prompt.builder';
import { AgentType } from '../../types/agent.type';
import { AITask } from '../../types/ai-task.types';
import { AIAgent } from '../interfaces/ai-agent.interface';
import { CompanionResponseSchema } from './companion.schema';

const EMPTY_ANSWER_FALLBACK =
  "I wasn't able to put together an answer for that just now. Could you try rephrasing or give me a bit more detail?";

@Injectable()
export class CompanionAgent implements AIAgent<
  CompanionDto,
  z.infer<typeof CompanionResponseSchema>
> {
  constructor(
    private readonly promptBuilder: PromptBuilder,
    private readonly chatModelFactory: LangChainChatModelFactory,
    private readonly toolAdapter: LangChainToolAdapter,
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

    const model = this.chatModelFactory.create({
      task: AITask.FINAL_RESPONSE,
      userId,
      requestId: dto.conversationId,
    });

    const { text } = await runToolCallingLoop({
      model,
      tools: this.toolAdapter.createTools(userId),
      messages: [
        new SystemMessage(
          [prompt.systemPrompt, COMPANION_SYSTEM_PROMPT].join('\n\n'),
        ),
        new HumanMessage(prompt.userPrompt),
      ],
    });

    return CompanionResponseSchema.parse({
      message: text.trim() || EMPTY_ANSWER_FALLBACK,
      conversationId: dto.conversationId,
    });
  }
}
