import { ISODateString, UUID } from "@/types";

import { Destination } from "../journey/destination";
import { MemoryMedia } from "./media";
import { AIReflection } from "./reflection";

export interface Memory {
  id: UUID;

  tripId: UUID;

  title: string;

  journal: string;

  destination: Destination;

  capturedAt: ISODateString;

  favorite: boolean;

  mood: string;

  tags: string[];

  media: MemoryMedia[];

  aiReflection?: AIReflection;
}
