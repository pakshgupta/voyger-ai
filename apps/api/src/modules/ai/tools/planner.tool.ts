import { Injectable } from '@nestjs/common';

import { PlannerAgent } from '../agents/planner/planner.agent';
import { PlannerDto } from '../dto/planner.dto';

import { AITool } from './tool.interface';

@Injectable()
export class PlannerTool implements AITool<PlannerDto, unknown> {
  readonly definition = {
    name: 'planner',
    description:
      'Creates a structured travel itinerary based on the traveler request.',
  };

  constructor(private readonly plannerAgent: PlannerAgent) {}

  execute(userId: string, input: PlannerDto): Promise<unknown> {
    return this.plannerAgent.execute(userId, input);
  }
}
