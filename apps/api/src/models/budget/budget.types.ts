import { Types } from 'mongoose';
import { BaseEntity } from '../../common/database';
import { Money } from '../../common/database/valueObject';
import { BudgetStatus } from './budget.enums';

export interface BudgetCategory {
  category: string;
  allocatedAmount: Money;
  spentAmount: Money;
}

export interface Budget extends BaseEntity {
  tripId: Types.ObjectId;
  totalBudget: Money;
  totalSpent: Money;
  categories: BudgetCategory[];
  status: BudgetStatus;
  notes?: string | null;
}
