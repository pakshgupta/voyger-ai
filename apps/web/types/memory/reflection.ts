import { ISODateString, UUID } from "@/types";

export interface AIReflection {
  id: UUID;

  summary: string;

  emotion: string;

  confidence: number;

  createdAt: ISODateString;
}
