import { z } from 'zod';

const MoneyInputSchema = z.object({
  amount: z.number().min(0),
  currency: z.string().trim().length(3).toUpperCase(),
});

const BudgetCategoryInputSchema = z.object({
  category: z.string().trim().min(1).max(50),
  allocatedAmount: MoneyInputSchema,
});

export const CreateBudgetSchema = z.object({
  tripId: z.string().min(1),
  totalBudget: MoneyInputSchema,
  categories: z.array(BudgetCategoryInputSchema).default([]),
  notes: z.string().trim().max(1000).optional(),
});

export type CreateBudgetInput = z.infer<typeof CreateBudgetSchema>;
