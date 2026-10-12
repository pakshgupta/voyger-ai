import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import { Injectable } from '@nestjs/common';

import { LangChainChatModelFactory } from '../../langchain/chat-model/langchain-chat-model.factory';
import { PromptBuilder } from '../../prompts/prompt.builder';
import { AgentType } from '../../types/agent.type';
import { AITask } from '../../types/ai-task.types';
import { AIAgent } from '../interfaces/ai-agent.interface';
import {
  TravelDNAOutputSchema,
  type TravelDNAOutput,
  type TravelDNARequest,
} from './travelDna.schema';

const TASK_PROMPT = [
  "Derive the traveler's Travel DNA from the memory above (previous Travel DNA, reflections and memories).",
  'Score a category 0-100 only when there is evidence for it; omit categories with none. List each category at most once.',
  'Put the supporting evidence for each score in `evidence`.',
].join('\n');

@Injectable()
export class TravelDNAAgent implements AIAgent<
  TravelDNARequest,
  TravelDNAOutput
> {
  constructor(
    private readonly promptBuilder: PromptBuilder,
    private readonly chatModelFactory: LangChainChatModelFactory,
  ) {}

  /** Proposes traits; saving them is a separate, explicit step. */
  async execute(userId: string): Promise<TravelDNAOutput> {
    const prompt = await this.promptBuilder.build({
      agent: AgentType.TRAVEL_DNA,
      userId,
      userPrompt: TASK_PROMPT,
    });

    const output = await this.chatModelFactory
      .create({ task: AITask.PLANNING, userId })
      .structured(TravelDNAOutputSchema)
      .invoke([
        new SystemMessage(prompt.systemPrompt),
        new HumanMessage(prompt.userPrompt),
      ]);

    return { traits: normalizeTraits(output.traits) };
  }
}

/** First entry per category wins; scores are clamped to the model's 0-100. */
function normalizeTraits(traits: TravelDNAOutput['traits']) {
  const seen = new Set<string>();

  return traits
    .filter((trait) => {
      if (seen.has(trait.category)) return false;
      seen.add(trait.category);

      return true;
    })
    .map((trait) => ({
      ...trait,
      score: Math.round(Math.min(100, Math.max(0, trait.score))),
    }));
}
