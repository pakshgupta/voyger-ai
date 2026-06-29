import { ISODateString, Url, UUID } from "@/types";

export type MediaType = "image" | "video" | "audio" | "document";

export interface MemoryMedia {
  id: UUID;

  type: MediaType;

  url: Url;

  thumbnail?: Url;

  width?: number;

  height?: number;

  uploadedAt: ISODateString;
}
