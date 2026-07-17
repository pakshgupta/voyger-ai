import { z } from 'zod';

import {
  ExpenseCategory,
  ExpenseSource,
} from '../../../models/expense/expense.enums';

const MoneyInputSchema = z.object({
  amount: z.number().min(0),
  currency: z.string().trim().length(3).toUpperCase(),
});

export const UpdateExpenseSchema = z.object({
  activityId: z.string().nullable().optional(),
  travelerId: z.string().nullable().optional(),
  title: z.string().trim().min(1).max(150).optional(),
  description: z.string().trim().max(1000).nullable().optional(),
  category: z.nativeEnum(ExpenseCategory).optional(),
  amount: MoneyInputSchema.optional(),
  source: z.nativeEnum(ExpenseSource).optional(),
  expenseDate: z.coerce.date().optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
});

export type UpdateExpenseInput = z.infer<typeof UpdateExpenseSchema>;
