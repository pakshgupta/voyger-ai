import { Inject, Injectable } from '@nestjs/common';

import type { MemoryProvider } from './interfaces/memory-provider.interface';
import { MEMORY_PROVIDER } from './memory-tokens';

@Injectable()
export class AIMemoryService {
  constructor(
    @Inject(MEMORY_PROVIDER)
    private readonly provider: MemoryProvider,
  ) {}

  getWorkingMemory(userId: string) {
    return this.provider.getWorkingMemory(userId);
  }

  getSemanticMemory(userId: string) {
    return this.provider.getSemanticMemory(userId);
  }

  getEpisodicMemory(userId: string) {
    return this.provider.getEpisodicMemory(userId);
  }

  getProceduralMemory() {
    return this.provider.getProceduralMemory();
  }
}
