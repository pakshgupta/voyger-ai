import { z } from 'zod';

export const CompanionResponseSchema = z.object({
  message: z.string().min(1),
  conversationId: z.string().optional(),
  suggestedActions: z
    .array(
      z.object({
        type: z.string(),
        label: z.string(),
      }),
    )
    .optional(),
});

export type CompanionResponse = z.infer<typeof CompanionResponseSchema>;
