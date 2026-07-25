import { ReflectionMood } from 'src/models/reflection/reflection.enums';

export interface ReflectionDto {
  userId: string;
  tripId: string;
  tripDayId?: string;
  title: string;
  summary: string;
  mood: ReflectionMood;
  highlights: string[];
  recommendations: string[];
  observations: string[];
  rating?: number;
  generatedBy: string;
  metadata?: unknown;
}
