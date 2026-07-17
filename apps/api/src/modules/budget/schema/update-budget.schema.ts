import { z } from 'zod';

const MoneyInputSchema = z.object({
  amount: z.number().min(0),
  currency: z.string().trim().length(3).toUpperCase(),
});

const BudgetCategoryInputSchema = z.object({
  category: z.string().trim().min(1).max(50),
  allocatedAmount: MoneyInputSchema,
});

export const UpdateBudgetSchema = z.object({
  totalBudget: MoneyInputSchema.optional(),
  categories: z.array(BudgetCategoryInputSchema).optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
});

export type UpdateBudgetInput = z.infer<typeof UpdateBudgetSchema>;
