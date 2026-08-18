import { z } from 'zod';

export const CompanionToolDecisionSchema = z.object({
  requiresTool: z.boolean(),
  toolName: z.string().optional(),
  toolInput: z.record(z.unknown()).optional(),
  reasoning: z.string(),
});

export type CompanionToolDecision = z.infer<typeof CompanionToolDecisionSchema>;
