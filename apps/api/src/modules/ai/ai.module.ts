import { Module } from '@nestjs/common';

import { PlannerAgent } from './agents/planner/planner.agent';
import { AIController } from './ai.controller';
import { AIService } from './ai.service';
import { OpenAIProvider } from './providers/openai.provider';
import { AI_PROVIDER_TOKEN } from './providers/provider.tokens';

@Module({
  controllers: [AIController],
  providers: [
    AIService,
    PlannerAgent,
    OpenAIProvider,
    { provide: AI_PROVIDER_TOKEN, useExisting: OpenAIProvider },
  ],
  exports: [AIService],
})
export class AIModule {}
