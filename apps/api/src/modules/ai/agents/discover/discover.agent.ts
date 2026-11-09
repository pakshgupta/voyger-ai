import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import { Injectable, Optional } from '@nestjs/common';
import { AiQuotaService } from 'src/common/ai-quota';
import { TripService } from 'src/modules/trip/trip.service';

import { LangChainChatModelFactory } from '../../langchain/chat-model/langchain-chat-model.factory';
import { AIMemoryService } from '../../memory/memory.service';
import { PromptBuilder } from '../../prompts/prompt.builder';
import { wikipediaPhoto } from '../../providers/geoapify/wikimedia';
import { AgentType } from '../../types/agent.type';
import { AITask } from '../../types/ai-task.types';
import {
  DISCOVER_COUNT,
  DiscoverOutputSchema,
  type DiscoverBasis,
  type DiscoverResult,
} from './discover.schema';

const CACHE_TTL_MS = 12 * 60 * 60 * 1000;

function taskPrompt(
  personalized: boolean,
  currency: string,
  today: string,
): string {
  return [
    `Suggest ${DISCOVER_COUNT} destinations for this traveler's next trip. Today is ${today}.`,
    personalized
      ? "Base every idea on the traveler's real Travel DNA, memories, reflections and trips given in context. In `why`, name the specific signal each idea builds on. Mix close matches with one or two thoughtful stretches."
      : "Voyager knows nothing about this traveler yet. Suggest a varied set (cities, nature, coast, culture) that is especially good to visit in the next 2 to 4 months, and explain the timing in `why`. Never claim to know the traveler's tastes or past.",
    'Avoid places the traveler has already planned or been to.',
    'Prefer specific places over whole countries. Be accurate: no invented facts.',
    `Give dailyBudget in ${currency}.`,
  ].join('\n');
}

/**
 * Destination ideas for the Discover screen. Grounded in what Voyager actually
 * knows about the traveler, and honest about it: the response says which
 * signals it used, and a new traveler gets clearly unpersonalized ideas.
 */
@Injectable()
export class DiscoverAgent {
  private readonly cache = new Map<
    string,
    { at: number; signature: string; result: DiscoverResult }
  >();

  constructor(
    private readonly promptBuilder: PromptBuilder,
    private readonly chatModelFactory: LangChainChatModelFactory,
    private readonly memory: AIMemoryService,
    private readonly trips: TripService,
    @Optional() private readonly quota?: AiQuotaService,
  ) {}

  async discover(
    userId: string,
    currency: string,
    options: {
      refresh?: boolean;
      /**
       * Take one of the traveler's AI uses if new ideas are generated (a
       * cached answer is free). Off when the route already took one.
       */
      chargeAi?: boolean;
    } = {},
  ): Promise<DiscoverResult> {
    const [semantic, episodic, trips] = await Promise.all([
      this.memory.getSemanticMemory(userId),
      this.memory.getEpisodicMemory(userId),
      this.trips.findAll(userId),
    ]);

    const basis: DiscoverBasis = {
      trips: trips.length,
      memories: episodic.memories.length,
      reflections: episodic.reflections.length,
      hasTravelDna: Boolean(semantic.travelDNA),
    };
    const personalized =
      basis.hasTravelDna ||
      basis.memories > 0 ||
      basis.reflections > 0 ||
      basis.trips > 0;

    // New signals (a trip, a memory) make the cached ideas stale.
    const signature = JSON.stringify({ basis, currency });
    const cached = this.cache.get(userId);

    if (
      !options.refresh &&
      cached &&
      cached.signature === signature &&
      Date.now() - cached.at < CACHE_TTL_MS
    ) {
      return cached.result;
    }

    const charge =
      options.chargeAi && this.quota ? await this.quota.consume(userId) : null;
    try {
      const result = await this.generate(
        userId,
        currency,
        trips,
        personalized,
        basis,
      );
      this.cache.set(userId, { at: Date.now(), signature, result });
      return result;
    } catch (error) {
      if (charge) await this.quota!.refund(charge);
      throw error;
    }
  }

  private async generate(
    userId: string,
    currency: string,
    trips: Awaited<ReturnType<TripService['findAll']>>,
    personalized: boolean,
    basis: DiscoverBasis,
  ): Promise<DiscoverResult> {
    const today = new Date().toISOString().slice(0, 10);
    const prompt = await this.promptBuilder.build({
      agent: AgentType.RECOMMENDATION,
      userId,
      userPrompt: [
        taskPrompt(personalized, currency, today),
        '## Trips the traveler has planned',
        trips.length
          ? trips
              .slice(0, 20)
              .map(
                (trip) =>
                  `- ${trip.title} (${new Date(trip.startDate).toISOString().slice(0, 10)})`,
              )
              .join('\n')
          : '- none yet',
      ].join('\n\n'),
    });

    const output = await this.chatModelFactory
      .create({ task: AITask.PLANNING, userId })
      .structured(DiscoverOutputSchema)
      .invoke([
        new SystemMessage(prompt.systemPrompt),
        new HumanMessage(prompt.userPrompt),
      ]);

    const ideas = output.destinations.slice(0, DISCOVER_COUNT);
    // Free lead photos from Wikipedia (no Google Places calls).
    const photos = await Promise.all(
      ideas.map(async (idea) => (await wikipediaPhoto(idea.name)) ?? undefined),
    );

    const result: DiscoverResult = {
      personalized,
      basis,
      currency,
      generatedAt: new Date().toISOString(),
      destinations: ideas.map((idea, index) => ({
        ...idea,
        id: `${index}-${idea.name}`,
        idealDays: Math.min(14, Math.max(2, Math.round(idea.idealDays))),
        tags: idea.tags.slice(0, 3),
        dailyBudget:
          idea.dailyBudget && idea.dailyBudget > 0
            ? Math.round(idea.dailyBudget)
            : null,
        photoUrl: photos[index],
      })),
    };

    return result;
  }
}
