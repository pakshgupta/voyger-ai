import { Module } from '@nestjs/common';

import { PlannerAgent } from './agents/planner/planner.agent';
import { AIController } from './ai.controller';
import { AIService } from './ai.service';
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
    PlannerAgent,
    OpenAIProvider,
    PromptBuilder,
    PlannerTool,
    ToolRegistry,
    { provide: AI_PROVIDER_TOKEN, useExisting: OpenAIProvider },
  ],
  exports: [AIService, PromptBuilder, PlannerAgent, ToolRegistry],
})
export class AIModule {}
