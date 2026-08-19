import { z } from 'zod';

export const CompanionToolRequestSchema = z.object({
  toolName: z.string().trim().min(1),

  toolInput: z.record(z.string(), z.unknown()).default({}),
});

export const CompanionToolDecisionSchema = z.object({
  requiresTool: z.boolean(),

  tools: z.array(CompanionToolRequestSchema).max(10).default([]),
});

export type CompanionToolDecision = z.infer<typeof CompanionToolDecisionSchema>;
