import { EpisodicMemory } from '../types/episodic-memory.type';
import { ProceduralMemory } from '../types/procedural-memory.type';
import { SemanticMemory } from '../types/semantic-memory.type';
import { WorkingMemory } from '../types/working-memory.type';

export interface MemoryProvider {
  getWorkingMemory(userId: string): Promise<WorkingMemory>;
  getSemanticMemory(userId: string): Promise<SemanticMemory>;
  getEpisodicMemory(userId: string): Promise<EpisodicMemory>;
  getProceduralMemory(): Promise<ProceduralMemory>;
}
