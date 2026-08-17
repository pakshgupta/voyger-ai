import { Module } from '@nestjs/common';

import { ActivityModule } from '../activity/activity.module';
import { BudgetModule } from '../budget/budget.module';
import { MemoryModule } from '../memory/memory.module';
import { TripModule } from '../trip/trip.module';
import { WeatherModule } from '../weather/weather.module';
import { CompanionAgent } from './agents/companion/companion.agent';
import { PlannerAgent } from './agents/planner/planner.agent';
import { AIController } from './ai.controller';
import { AIService } from './ai.service';
import { CompanionService } from './companion/companion.service';
import { AIMemoryModule } from './memory/memory.module';
import { PromptBuilder } from './prompts/prompt.builder';
import { OpenAIProvider } from './providers/openai.provider';
import { AI_PROVIDER_TOKEN } from './providers/provider.tokens';
import { AgentRegistry } from './registory/agent.registory';
import { ActivityTool } from './tools/activity.tool';
import { BudgetTool } from './tools/budget.tool';
import { MemoryTool } from './tools/memory.tool';
import { PlannerTool } from './tools/planner.tool';
import { ToolRegistry } from './tools/tool.registory';
import { TripTool } from './tools/trip.tool';
import { WeatherTool } from './tools/weather.tool';

@Module({
  imports: [
    AIMemoryModule,
    MemoryModule,
    TripModule,
    ActivityModule,
    BudgetModule,
    WeatherModule,
  ],
  controllers: [AIController],
  providers: [
    AIService,
    CompanionService,
    PlannerAgent,
    CompanionAgent,
    OpenAIProvider,
    PromptBuilder,
    PlannerTool,
    MemoryTool,
    TripTool,
    ActivityTool,
    BudgetTool,
    WeatherTool,
    AgentRegistry,
    ToolRegistry,
    { provide: AI_PROVIDER_TOKEN, useExisting: OpenAIProvider },
  ],
  exports: [
    AIService,
    CompanionService,
    PromptBuilder,
    PlannerAgent,
    AgentRegistry,
    ToolRegistry,
  ],
})
export class AIModule {}
