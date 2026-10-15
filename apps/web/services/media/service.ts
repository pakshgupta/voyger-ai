import type { PhotoPatch, TripPhoto } from "@/features/journal/types";

import { apiClient, request } from "../api";
import { mediaEndpoints } from "./endpoints";

export interface PhotoUpload {
  file: Blob;
  fileName: string;
  tripId: string;
  activityId?: string | null;
  takenAt?: Date | null;
}

export const mediaService = {
  /** Every photo of one trip, oldest first. */
  forTrip(tripId: string) {
    return request.get<TripPhoto[]>(mediaEndpoints.root, {
      params: { tripId },
    });
  },

  /** All of the traveler's photos (for album covers). */
  all() {
    return request.get<TripPhoto[]>(mediaEndpoints.root);
  },

  async upload(upload: PhotoUpload, onProgress?: (fraction: number) => void) {
    const form = new FormData();
    form.append("file", upload.file, upload.fileName);
    form.append("tripId", upload.tripId);
    if (upload.activityId) form.append("activityId", upload.activityId);
    if (upload.takenAt) form.append("takenAt", upload.takenAt.toISOString());

    const response = await apiClient.post<{ data: TripPhoto }>(
      mediaEndpoints.upload,
      form,
      {
        headers: { "Content-Type": "multipart/form-data" },
        // Phones on hotel wifi are slow.
        timeout: 120_000,
        onUploadProgress: (event) =>
          event.total && onProgress?.(event.loaded / event.total),
      },
    );

    return response.data.data;
  },

  update(id: string, patch: PhotoPatch) {
    return request.patch<TripPhoto>(mediaEndpoints.details(id), patch);
  },

  remove(id: string) {
    return request.delete<unknown>(mediaEndpoints.details(id));
  },
};
