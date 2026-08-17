import { Injectable } from '@nestjs/common';
import { AIMemoryService } from '../memory/memory.service';
import { AITool } from './tool.interface';

export interface MemoryToolInput {
  type?: 'working' | 'episodic' | 'semantic' | 'procedural';
}

@Injectable()
export class MemoryTool implements AITool<MemoryToolInput, unknown> {
  readonly definition = {
    name: 'memory',

    description:
      'Retrieves relevant information from the traveler memory system, including working, episodic, semantic, and procedural memory.',
  };

  constructor(private readonly memoryService: AIMemoryService) {}

  async execute(userId: string, input: MemoryToolInput): Promise<unknown> {
    switch (input.type) {
      case 'working':
        return this.memoryService.getWorkingMemory(userId);

      case 'episodic':
        return this.memoryService.getEpisodicMemory(userId);

      case 'semantic':
        return this.memoryService.getSemanticMemory(userId);

      case 'procedural':
        return this.memoryService.getProceduralMemory();

      default:
        return {
          working: await this.memoryService.getWorkingMemory(userId),
          episodic: await this.memoryService.getEpisodicMemory(userId),
          semantic: await this.memoryService.getSemanticMemory(userId),
          procedural: await this.memoryService.getProceduralMemory(),
        };
    }
  }
}
