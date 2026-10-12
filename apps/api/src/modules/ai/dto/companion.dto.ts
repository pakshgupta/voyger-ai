import { z } from 'zod';

const OBJECT_ID = /^[a-f\d]{24}$/i;

/**
 * `conversationId` continues a saved conversation (omit it to start one).
 * There is deliberately no free-form `context`: anything a client could put
 * there would be injected into the model's system prompt.
 */
export const CompanionSchema = z.object({
  message: z.string().trim().min(1).max(4000),
  conversationId: z
    .string()
    .regex(OBJECT_ID, 'Invalid conversation id')
    .optional(),
  tripId: z.string().regex(OBJECT_ID, 'Invalid trip id').optional(),
});

export type CompanionDto = z.infer<typeof CompanionSchema>;
