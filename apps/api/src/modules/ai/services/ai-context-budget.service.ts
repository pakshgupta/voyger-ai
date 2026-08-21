import { Injectable } from '@nestjs/common';

import {
  AI_CONTEXT_BUDGET,
  AIContextBudget,
} from '../constants/ai-context-budget';
import { AITask } from '../types/ai-task.types';

@Injectable()
export class AIContextBudgetService {
  getBudget(task: AITask): AIContextBudget {
    const budget = AI_CONTEXT_BUDGET[task];

    if (!budget) {
      throw new Error(`No context budget configured for AI task "${task}".`);
    }

    return budget;
  }

  truncate(text: string, task: AITask): string {
    const budget = this.getBudget(task);

    if (text.length <= budget.maxInputCharacters) {
      return text;
    }

    return `${text.slice(
      0,
      budget.maxInputCharacters,
    )}\n\n[Context truncated due to AI budget limit.]`;
  }
}
