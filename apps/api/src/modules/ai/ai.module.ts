import { Module } from '@nestjs/common';

import { CompanionAgent } from './agents/companion/companion.agent';
import { PlannerAgent } from './agents/planner/planner.agent';
import { AIController } from './ai.controller';
import { AIService } from './ai.service';
import { CompanionService } from './companion/companion.service';
import { AIMemoryModule } from './memory/memory.module';
import { PromptBuilder } from './prompts/prompt.builder';
import { OpenAIProvider } from './providers/openai.provider';
import { AI_PROVIDER_TOKEN } from './providers/provider.tokens';
import { PlannerTool } from './tools/planner.tool';
import { ToolRegistry } from './tools/tool.registory';

@Module({
  imports: [AIMemoryModule],
  controllers: [AIController],
  providers: [
    AIService,
    CompanionService,
    PlannerAgent,
    CompanionAgent,
    OpenAIProvider,
    PromptBuilder,
    PlannerTool,
    ToolRegistry,
    { provide: AI_PROVIDER_TOKEN, useExisting: OpenAIProvider },
  ],
  exports: [AIService, PromptBuilder, PlannerAgent, ToolRegistry],
})
export class AIModule {}
