import { z } from 'zod';

export const CompanionSchema = z.object({
  message: z.string().trim().min(1),
  conversationId: z.string().trim().min(1).optional(),
  tripId: z.string().trim().min(1).optional(),
  context: z.record(z.unknown()).optional(),
});

export type CompanionDto = z.infer<typeof CompanionSchema>;
