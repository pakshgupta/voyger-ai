import { Types } from "mongoose";
import { BaseEntity } from "../../common/database";
import { AnalysisStatus } from "./mediaAnalysis.enums";

export interface DetectedEntity {
  name: string;
  confidence: number;
}

export interface MemoryCandidate {
  observation: string;
}

export interface MediaAnalysis extends BaseEntity {
  mediaId: Types.ObjectId;
  status: AnalysisStatus;
  labels: DetectedEntity[];
  landmarks: DetectedEntity[];
  detectedPlaceId?: Types.ObjectId | null;
  caption?: string | null;
  summary?: string | null;
  memoryCandidates: MemoryCandidate[];
}
