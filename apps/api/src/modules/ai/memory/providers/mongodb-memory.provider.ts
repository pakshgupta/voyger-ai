import { Injectable } from '@nestjs/common';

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

  async getWorkingMemory(userId: string): Promise<WorkingMemory> {
    return {
      currentConversation: [],
    };
  }

  async getSemanticMemory(userId: string): Promise<SemanticMemory> {
    const travelDNA = await this.travelDNAService.findByUserId(userId);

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
        title: memory.title,
        summary: memory.description,
        importance: memory.importance,
        tripId: memory.tripId?.toString(),
        createdAt: memory.createdAt,
      })),

      reflections: reflections.map((reflection) => ({
        id: reflection._id.toString(),
        content: reflection.content,
        createdAt: reflection.createdAt,
      })),
    };
  }

  async getProceduralMemory(): Promise<ProceduralMemory> {
    return {
      planningStrategy: '',
      reflectionStrategy: '',
      recommendationStrategy: '',
    };
  }
}
