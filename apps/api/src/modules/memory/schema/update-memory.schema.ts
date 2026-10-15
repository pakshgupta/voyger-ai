import { z } from 'zod';

import {
  MemoryImportance,
  MemorySource,
  MemoryType,
} from '../../../models/memory/memory.enums';

export const UpdateMemorySchema = z.object({
  googlePlaceId: z.string().trim().optional(),
  mediaId: z
    .string()
    .regex(/^[a-f\d]{24}$/i, 'Invalid id')
    .nullable()
    .optional(),
  activityId: z
    .string()
    .regex(/^[a-f\d]{24}$/i, 'Invalid id')
    .nullable()
    .optional(),
  type: z.nativeEnum(MemoryType).optional(),
  source: z.nativeEnum(MemorySource).optional(),
  observation: z.string().trim().min(1).max(4000).optional(),
  tags: z.array(z.string().trim()).optional(),
  importance: z.nativeEnum(MemoryImportance).optional(),
  confidence: z.number().min(0).max(1).nullable().optional(),
  isArchived: z.boolean().optional(),
});

export type UpdateMemoryInput = z.infer<typeof UpdateMemorySchema>;
