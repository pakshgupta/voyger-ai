import { Injectable, NotFoundException } from '@nestjs/common';

import { MemoryService } from '../../../memory/memory.service';
import { ReflectionService } from '../../../reflection/reflection.service';
import { TravelDNAService } from '../../../travelDNA/travelDNA.service';

import { MemoryProvider } from '../interfaces/memory-provider.interface';

import { EpisodicMemory } from '../types/episodic-memory.type';
import { ProceduralMemory } from '../types/procedural-memory.type';
import { SemanticMemory } from '../types/semantic-memory.type';
import { WorkingMemory } from '../types/working-memory.type';

@Injectable()
export class MongoDBMemoryProvider implements MemoryProvider {
  constructor(
    private readonly memoryService: MemoryService,
    private readonly reflectionService: ReflectionService,
    private readonly travelDNAService: TravelDNAService,
  ) {}

  getWorkingMemory(_userId: string): Promise<WorkingMemory> {
    return Promise.resolve({
      currentConversation: [],
    });
  }

  async getSemanticMemory(userId: string): Promise<SemanticMemory> {
    // A traveler who has no Travel DNA yet is normal, not an error.
    const travelDNA = await this.travelDNAService
      .findByUserId(userId)
      .catch((error: unknown) => {
        if (error instanceof NotFoundException) return null;

        throw error;
      });

    return {
      travelDNA,
      preferences: {},
    };
  }

  async getEpisodicMemory(userId: string): Promise<EpisodicMemory> {
    const memories = await this.memoryService.findAll(userId);

    const reflections = await this.reflectionService.findByUser(userId);

    return {
      memories: memories.map((memory) => ({
        id: memory._id.toString(),
        title: this.createMemoryTitle(memory.observation),
        summary: memory.observation,
        importance: memory.importance,
        tripId: memory.tripId?.toString(),
        createdAt: memory.createdAt,
      })),

      reflections: reflections.map((reflection) => ({
        id: reflection._id.toString(),
        content: reflection.summary,
        createdAt: reflection.createdAt,
      })),
    };
  }

  getProceduralMemory(): Promise<ProceduralMemory> {
    return Promise.resolve({
      planningStrategy: '',

      reflectionStrategy: '',

      recommendationStrategy: '',
    });
  }

  private createMemoryTitle(observation: string): string {
    const cleanObservation = observation.trim();

    if (cleanObservation.length <= 80) {
      return cleanObservation;
    }

    return `${cleanObservation.slice(0, 77)}...`;
  }
}
