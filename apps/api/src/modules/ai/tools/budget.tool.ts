import { Injectable } from '@nestjs/common';
import { BudgetService } from 'src/modules/budget/budget.service';
import { AITool } from './tool.interface';

export interface BudgetToolInput {
  tripId: string;
}

@Injectable()
export class BudgetTool implements AITool<BudgetToolInput, unknown> {
  readonly definition = {
    name: 'budget',
    description:
      'Retrieves the budget and spending information for a traveler trip.',
  };

  constructor(private readonly budgetService: BudgetService) {}

  execute(userId: string, input: BudgetToolInput): Promise<unknown> {
    return this.budgetService.findByTrip(userId, input.tripId);
  }
}
