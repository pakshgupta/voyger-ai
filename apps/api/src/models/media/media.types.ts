import { Types } from "mongoose";
import { BaseEntity } from "../../common/database";
import { MediaStatus, MediaType, StorageProvider } from "./media.enums";

export interface Media extends BaseEntity {
  userId: Types.ObjectId;
  uploadedByTravelerId?: Types.ObjectId | null;
  tripId?: Types.ObjectId | null;
  placeId?: Types.ObjectId | null;
  mediaCollectionId?: Types.ObjectId | null;
  type: MediaType;
  mimeType: string;
  status: MediaStatus;
  storageProvider: StorageProvider;
  storageKey: string;
  secureUrl: string;
  processingVersion: number;
}
