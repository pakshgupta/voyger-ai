import { z } from 'zod';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

/** What a traveler can change about a photo they uploaded. */
export const UpdateMediaSchema = z.object({
  caption: z.string().trim().max(300).nullable().optional(),
  /** Move the photo to another plan on the same trip, or unlink it. */
  activityId: objectId.nullable().optional(),
  takenAt: z.coerce.date().nullable().optional(),
});

export type UpdateMediaInput = z.infer<typeof UpdateMediaSchema>;
