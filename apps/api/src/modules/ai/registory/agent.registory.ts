import { Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';

import { CompanionAgent } from '../agents/companion/companion.agent';
import { AIAgent } from '../agents/interfaces/ai-agent.interface';
import { PlannerAgent } from '../agents/planner/planner.agent';
import { RecommendationAgent } from '../agents/recommendation/recommendation.agent';
import { ReflectionAgent } from '../agents/reflection/reflection.agent';
import { TravelDNAAgent } from '../agents/travelDna/travelDna.agent';
import { AgentType } from '../types/agent.type';

@Injectable()
export class AgentRegistry implements OnModuleInit {
  private readonly agents = new Map<AgentType, AIAgent<unknown, unknown>>();

  constructor(
    private readonly plannerAgent: PlannerAgent,
    private readonly companionAgent: CompanionAgent,
    private readonly reflectionAgent: ReflectionAgent,
    private readonly travelDNAAgent: TravelDNAAgent,
    private readonly recommendationAgent: RecommendationAgent,
  ) {}

  onModuleInit(): void {
    this.register(AgentType.PLANNER, this.plannerAgent);
    this.register(AgentType.COMPANION, this.companionAgent);
    this.register(AgentType.REFLECTION, this.reflectionAgent);
    this.register(AgentType.TRAVEL_DNA, this.travelDNAAgent);
    this.register(AgentType.RECOMMENDATION, this.recommendationAgent);
  }

  register(type: AgentType, agent: AIAgent<unknown, unknown>): void {
    this.agents.set(type, agent);
  }

  get<TInput, TOutput>(type: AgentType): AIAgent<TInput, TOutput> {
    const agent = this.agents.get(type);

    if (!agent) {
      throw new NotFoundException(`AI agent "${type}" is not registered.`);
    }

    return agent as AIAgent<TInput, TOutput>;
  }

  has(type: AgentType): boolean {
    return this.agents.has(type);
  }

  list(): AgentType[] {
    return Array.from(this.agents.keys());
  }

  execute<TInput, TOutput>(
    type: AgentType,
    userId: string,
    input: TInput,
  ): Promise<TOutput> {
    return this.get<TInput, TOutput>(type).execute(userId, input);
  }
}
