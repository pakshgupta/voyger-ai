import { z } from 'zod';

export const ChatSchema = z.object({
  message: z.string().trim().min(1),
  conversationId: z.string().optional(),
  tripId: z.string().optional(),
});

export type ChatDto = z.infer<typeof ChatSchema>;
