import { z } from 'zod';
import { ExpenseCategory } from 'src/models/expense/expense.enums';

const ID = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
const AMOUNT = z
  .number()
  .positive('Enter an amount above zero')
  .max(10_000_000)
  .transform((n) => Math.round(n * 100) / 100);

export const AddExpenseSchema = z.object({
  title: z.string().trim().min(1, 'What was it for?').max(150),
  amount: AMOUNT,
  /** Traveler id of who paid. */
  paidBy: ID,
  /** Traveler ids sharing it; omitted or empty = everyone on the trip. */
  splitBetween: z.array(ID).max(20).optional(),
  category: z.nativeEnum(ExpenseCategory).optional(),
  /** yyyy-MM-dd; today when omitted. */
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});

export type AddExpenseInput = z.infer<typeof AddExpenseSchema>;

export const AddSettlementSchema = z.object({
  /** Who paid back. */
  from: ID,
  /** Who was paid. */
  to: ID,
  amount: AMOUNT,
});

export type AddSettlementInput = z.infer<typeof AddSettlementSchema>;

export const CreatePollSchema = z.object({
  question: z.string().trim().min(3, 'Ask a question').max(200),
  options: z
    .array(z.string().trim().min(1).max(120))
    .min(2, 'Give at least two choices')
    .max(8)
    .refine(
      (options) =>
        new Set(options.map((o) => o.toLowerCase())).size === options.length,
      'Choices must be different',
    ),
});

export type CreatePollInput = z.infer<typeof CreatePollSchema>;

export const VoteSchema = z.object({ optionId: z.string().uuid() });

export type VoteInput = z.infer<typeof VoteSchema>;
