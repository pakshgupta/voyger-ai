import { BaseEntity } from '../../common/database';
import { ReflectionMood } from './reflection.enums';

export interface Reflection extends BaseEntity {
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
  metadata?: Record<string, unknown>;
}
