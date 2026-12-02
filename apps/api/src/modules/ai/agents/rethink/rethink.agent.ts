import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import { Injectable } from '@nestjs/common';
import { LangChainChatModelFactory } from '../../langchain/chat-model/langchain-chat-model.factory';
import { PromptBuilder } from '../../prompts/prompt.builder';
import { AgentType } from '../../types/agent.type';
import { AITask } from '../../types/ai-task.types';
import { RethinkOutputSchema, type RethinkOutput } from './rethink.schema';

export interface RethinkRequest {
  destination: string;
  /** "HH:mm" at the destination. */
  now: string;
  /** Why the traveler wants a change, in their words or as a preset. */
  reason: string;
  weather: string | null;
  remaining: {
    id: string;
    title: string;
    time: string;
    pinned: boolean;
    duration: number;
  }[];
  ideas: string[];
}

const REASONS: Record<string, string> = {
  tired:
    'The traveler is tired and wants a gentler rest of the day. Remove or shorten tiring plans; any addition must be restful and close by (a cafe, a garden to sit in), and usually none is needed.',
  rain: 'It is raining; outdoor plans should give way to indoor ones.',
  late: 'The traveler is running behind and needs a lighter rest of the day.',
  more: 'The traveler has energy left and would welcome one more good thing.',
};

/**
 * Proposes a reshaped rest of the day when plans meet reality. It only ever
 * proposes: the traveler accepts or ignores it.
 */
@Injectable()
export class RethinkDayAgent {
  constructor(
    private readonly promptBuilder: PromptBuilder,
    private readonly chatModelFactory: LangChainChatModelFactory,
  ) {}

  async propose(
    userId: string,
    request: RethinkRequest,
  ): Promise<RethinkOutput> {
    const reason =
      REASONS[request.reason] ?? `The traveler says: "${request.reason}"`;

    const prompt = await this.promptBuilder.build({
      agent: AgentType.PLANNER,
      userId,
      userPrompt: [
        `You are helping a traveler in ${request.destination} reshape the REST of today. It is ${request.now} there.`,
        reason,
        request.weather ? `Weather today: ${request.weather}.` : '',
        'Rules:',
        '- Only change the remaining plans listed below. Use their ids exactly.',
        '- Pinned plans are bookings or fixed times: always keep them.',
        '- Prefer fewer, better plans. Do not add more than 2 plans.',
        '- New plans should come from the ideas list when one fits; never invent bookings.',
        '- Return every remaining plan in "changes".',
        '- Never say a plan is booked or reserved unless it is marked PINNED, and even then only say the traveler fixed its time.',
        '- The summary names what changes, specifically (e.g. "A shorter cathedral visit and a quiet coffee instead of the square").',
        '## Remaining plans',
        request.remaining
          .map(
            (p) =>
              `- id=${p.id} | ${p.time} | ${p.title} | ${p.duration} min${p.pinned ? ' | PINNED' : ''}`,
          )
          .join('\n') || '- none',
        '## Ideas found for this trip (not in the plan)',
        request.ideas.length
          ? request.ideas.map((i) => `- ${i}`).join('\n')
          : '- none',
      ]
        .filter(Boolean)
        .join('\n'),
    });

    return this.chatModelFactory
      .create({ task: AITask.ANALYSIS, userId })
      .structured(RethinkOutputSchema)
      .invoke([
        new SystemMessage(prompt.systemPrompt),
        new HumanMessage(prompt.userPrompt),
      ]);
  }
}
