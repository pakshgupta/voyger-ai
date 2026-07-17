import { z } from 'zod';

import {
  ExpenseCategory,
  ExpenseSource,
} from '../../../models/expense/expense.enums';

const MoneyInputSchema = z.object({
  amount: z.number().min(0),
  currency: z.string().trim().length(3).toUpperCase(),
});

export const CreateExpenseSchema = z.object({
  tripId: z.string().min(1),
  budgetId: z.string().optional(),
  activityId: z.string().optional(),
  travelerId: z.string().optional(),
  title: z.string().trim().min(1).max(150),
  description: z.string().trim().max(1000).optional(),
  category: z.nativeEnum(ExpenseCategory),
  amount: MoneyInputSchema,
  source: z.nativeEnum(ExpenseSource).default(ExpenseSource.USER),
  expenseDate: z.coerce.date(),
  notes: z.string().trim().max(1000).optional(),
});

export type CreateExpenseInput = z.infer<typeof CreateExpenseSchema>;
