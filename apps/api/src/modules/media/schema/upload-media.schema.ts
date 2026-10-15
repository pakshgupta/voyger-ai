import { z } from 'zod';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

/** Multipart fields arrive as strings; empty ones mean "not given". */
const optional = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((v) => (v === '' ? undefined : v), schema.optional());

export const UploadMediaSchema = z.object({
  tripId: optional(objectId),
  /** A plan on that trip: the place the photo was taken. Needs `tripId`. */
  activityId: optional(objectId),
  travelerId: optional(objectId),
  googlePlaceId: optional(z.string().trim().max(200)),
  caption: optional(z.string().trim().max(300)),
  takenAt: optional(z.coerce.date()),
});

export type UploadMediaInput = z.infer<typeof UploadMediaSchema>;
