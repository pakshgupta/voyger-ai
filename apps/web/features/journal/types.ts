/** A photo (or video) on a trip, as `GET /media?tripId=` returns it. */
export interface TripPhoto {
  _id: string;
  tripId: string | null;
  /** The plan (place) it was taken at, if the traveler said. */
  activityId: string | null;
  caption: string | null;
  /** When it was taken, as the device reported it. */
  takenAt: string | null;
  width: number | null;
  height: number | null;
  type: "image" | "video";
  secureUrl: string;
  createdAt: string;
  /** On a shared trip: false for a friend's photo. */
  mine?: boolean;
  /** Who added it, on a shared trip. */
  addedBy?: string | null;
}

export interface PhotoPatch {
  caption?: string | null;
  activityId?: string | null;
}

/** A note the traveler wrote about a place on the trip. */
export interface TripNote {
  _id: string;
  tripId: string | null;
  activityId?: string | null;
  observation: string;
  createdAt: string;
}
