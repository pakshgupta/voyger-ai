import { z } from 'zod';

import {
  MemoryImportance,
  MemorySource,
  MemoryType,
} from '../../../models/memory/memory.enums';

export const CreateMemorySchema = z.object({
  tripId: z.string().optional(),
  googlePlaceId: z.string().trim().optional(),
  mediaId: z.string().optional(),
  type: z.nativeEnum(MemoryType),
  source: z.nativeEnum(MemorySource),
  observation: z.string().trim().min(1).max(4000),
  tags: z.array(z.string().trim()).default([]),
  importance: z.nativeEnum(MemoryImportance).default(MemoryImportance.MEDIUM),
  confidence: z.number().min(0).max(1).optional(),
});

export type CreateMemoryInput = z.infer<typeof CreateMemorySchema>;
